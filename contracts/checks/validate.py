#!/usr/bin/env python3
"""Check v1 fixtures and cross-record invariants using only the Python standard library.

The shape checker implements the JSON Schema keywords used in v1/schema.json.
It is not a general JSON Schema implementation; consumers may use Draft 2020-12.
"""

import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
SCHEMA = json.loads((ROOT / "v1/schema.json").read_text())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def shape(value, schema, path="$", root=SCHEMA):
    if "$ref" in schema:
        target = root
        for key in schema["$ref"].removeprefix("#/").split("/"):
            target = target[key]
        shape(value, target, path, root)
        return
    for keyword in ("oneOf", "anyOf"):
        if keyword in schema:
            matches = 0
            for option in schema[keyword]:
                try:
                    shape(value, option, path, root)
                    matches += 1
                except ValueError:
                    pass
            require(matches == 1 if keyword == "oneOf" else matches > 0,
                    f"{path}: failed {keyword}")
    types = {
        "object": isinstance(value, dict), "array": isinstance(value, list),
        "string": isinstance(value, str), "null": value is None,
        "integer": type(value) is int,
    }
    if "type" in schema:
        allowed = schema["type"]
        allowed = allowed if isinstance(allowed, list) else [allowed]
        require(any(types[t] for t in allowed), f"{path}: wrong type")
    if "const" in schema:
        require(value == schema["const"], f"{path}: wrong constant")
    if "enum" in schema:
        require(value in schema["enum"], f"{path}: unknown enum value")
    if isinstance(value, dict):
        require(set(schema.get("required", [])) <= value.keys(), f"{path}: missing field")
        properties = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            require(value.keys() <= properties.keys(), f"{path}: unexpected field")
        for key in value.keys() & properties.keys():
            shape(value[key], properties[key], f"{path}.{key}", root)
    if isinstance(value, list):
        require(len(value) >= schema.get("minItems", 0), f"{path}: too few items")
        require(len(value) <= schema.get("maxItems", float("inf")), f"{path}: too many items")
        if schema.get("uniqueItems"):
            require(len({json.dumps(x, sort_keys=True) for x in value}) == len(value),
                    f"{path}: duplicate item")
        for index, item in enumerate(value):
            shape(item, schema.get("items", {}), f"{path}[{index}]", root)
    if isinstance(value, str):
        require(len(value) >= schema.get("minLength", 0), f"{path}: empty string")
    if type(value) is int:
        require(value >= schema.get("minimum", -float("inf")), f"{path}: below minimum")
        require(value <= schema.get("maximum", float("inf")), f"{path}: above maximum")


def index_unique(records, key="id"):
    result = {r[key]: r for r in records}
    require(len(result) == len(records), f"duplicate {key}")
    return result


def check_private(record):
    session = record["session"]
    turns = index_unique(record["turns"])
    segments = index_unique(record["segments"])
    ordered = sorted(turns.values(), key=lambda t: t["order"])
    require([(t["order"], t["kind"], t["slot"]) for t in ordered] == [
        (1, "meal_memory", "A"), (2, "meal_memory", "B"),
        (3, "listening", "A"), (4, "listening", "B")], "turn order/slots")
    unfinished = False
    request_ids = []
    revisions = []
    for turn in ordered:
        completed = turn["status"] == "completed"
        require(not (unfinished and completed), "completion skipped an earlier turn")
        unfinished |= not completed
        require(completed == (turn["completion"] is not None), "completion/status mismatch")
        if completed:
            request_ids.append(turn["completion"]["request_id"])
            revisions.append(turn["completion"]["session_revision"])
    require(len(set(request_ids)) == len(request_ids), "duplicate completion request")
    require(revisions == sorted(set(revisions)) and
            all(r <= session["revision"] for r in revisions), "completion revisions")
    active = [t for t in ordered if t["status"] == "active"]
    require([t["id"] for t in active] ==
            ([] if session["active_turn_id"] is None else [session["active_turn_id"]]),
            "active turn mismatch")
    if active:
        turn = active[0]
        require(all(t["status"] == "completed" for t in ordered[:turn["order"] - 1]),
                "active turn skipped an earlier turn")
        require(session["stage"] == turn["kind"], "active turn/stage mismatch")
    by_turn = {tid: [] for tid in turns}
    for segment in segments.values():
        require(segment["turn_id"] in turns, "segment from unknown turn")
        turn = turns[segment["turn_id"]]
        require(turn["status"] != "pending", "segment on pending turn")
        require(turn["completion"] is None or turn["completion"]["action"] != "pass",
                "passed turn has evidence")
        require(segment["text_basis"] != "synthetic_paraphrase" or "sample" in record,
                "synthetic segment requires a sample label")
        by_turn[turn["id"]].append(segment)
    for items in by_turn.values():
        require(sorted(s["sequence"] for s in items) == list(range(1, len(items) + 1)),
                "segment sequence must be unique and contiguous per turn")
    if session["stage"] not in ("meal_memory", "listening"):
        require(session["capture_state"] == "stopped", "capture outside recorded stages")
        require(not active, "active turn outside recorded stages")
    if session["capture_state"] in ("starting", "active", "stopping"):
        require(session["capture_permission"] == "granted", "capture lacks permission")
    if session["stage"] == "icebreaker":
        require(not segments and all(t["status"] == "pending" for t in ordered),
                "icebreaker has recorded content")
    if session["stage"] in ("waiting_for_plate", "reveal", "naming", "archive", "completed"):
        require(all(t["status"] == "completed" for t in ordered), "listening unfinished")
    if session["stage"] in ("archive", "completed"):
        require(session["physical_naming"] == "completed", "archive before physical naming")
        require(session["active_contribution_id"] is not None, "saved contribution missing")

    def refs(evidence, allowed=None):
        require(len({e["segment_id"] for e in evidence}) == len(evidence), "duplicate evidence")
        for item in evidence:
            require(item["segment_id"] in segments, "unknown evidence")
            segment = segments[item["segment_id"]]
            require(turns[segment["turn_id"]]["slot"] == item["slot"], "wrong evidence slot")
            if allowed is not None:
                require(item["segment_id"] in allowed, "evidence outside frozen input")

    job = record["image_job"]
    meal_ids = {s["id"] for t in ordered[:2] for s in by_turn[t["id"]]}
    components = {}
    if job:
        require(job["session_id"] == session["id"], "image belongs to another session")
        require(all(t["status"] == "completed" and by_turn[t["id"]] for t in ordered[:2]),
                "image requires both completed meal stories")
        require(job["meal_input"]["turn_ids"] == [t["id"] for t in ordered[:2]], "meal turns")
        require(set(job["meal_input"]["segment_ids"]) == meal_ids, "image input is not meal-only")
        require(job["request_key"] == f'{session["id"]}:food-image:meal-{job["meal_input"]["revision"]}',
                "image request key changed")
        require((job["status"] == "succeeded") == (job["asset"] is not None), "image asset/status")
        require((job["status"] == "failed") == (job["failure_code"] is not None), "image failure/status")
        components = index_unique(job["composition"]["components"])
        require({c["source_slot"] for c in components.values()} == {"A", "B"},
                "composition must represent both people")
        for component in components.values():
            refs(component["evidence_refs"], meal_ids)
            require(all(e["slot"] == component["source_slot"] for e in component["evidence_refs"]),
                    "component attribution mismatch")
        if job["asset"] and job["asset"]["provenance"] == "fixture_placeholder":
            require("sample" in record and job["provider_reference"] is None,
                    "placeholder presented as provider output")
    layer = record["story_layer"]
    if layer:
        require(job is not None, "story layer lacks meal composition")
        require(layer["session_id"] == session["id"], "story belongs to another session")
        require(all(t["status"] == "completed" for t in ordered[2:]), "listening unfinished")
        require(layer["input"]["meal_input_revision"] == job["meal_input"]["revision"],
                "story references wrong meal revision")
        require(layer["input"]["listening_turn_ids"] == [t["id"] for t in ordered[2:]],
                "wrong listening turns")
        require(set(layer["input"]["segment_ids"]) == set(segments), "story input not frozen")
        require((layer["status"] == "needs_review") == bool(layer["review_reasons"]),
                "story review reasons/status")
        if any(not by_turn[t["id"]] for t in ordered[2:]):
            require(layer["status"] == "needs_review", "passed listening requires review")
        if layer["status"] == "ready":
            require({e["source_slot"] for e in layer["entries"]} == {"A", "B"},
                    "ready story layer must represent both sources")
        index_unique(layer["entries"])
        for entry in layer["entries"]:
            require(entry["component_id"] in components, "unknown story component")
            require(components[entry["component_id"]]["source_slot"] == entry["source_slot"],
                    "story component attribution")
            require(entry["source_slot"] != entry["listener_slot"], "listener must be partner")
            refs(entry["evidence_refs"], layer["input"]["segment_ids"])
            evidence = [segments[e["segment_id"]] for e in entry["evidence_refs"]]
            require(any(s["id"] in meal_ids and turns[s["turn_id"]]["slot"] == entry["source_slot"]
                        for s in evidence), "story lacks source meal evidence")
            require(any(turns[s["turn_id"]]["kind"] == "listening" and
                        turns[s["turn_id"]]["slot"] == entry["listener_slot"] for s in evidence),
                    "story lacks partner listening evidence")
            if entry["wording"] == "quotation":
                require("quoted_slot" in entry, "quotation needs speaker attribution")
                require(any(s["text_basis"] == "verbatim_transcript" and entry["text"] in s["text"] and
                            turns[s["turn_id"]]["slot"] == entry["quoted_slot"]
                            for s in evidence), "quotation lacks exact verbatim evidence")
            else:
                require("quoted_slot" not in entry, "non-quotation has quoted speaker")
            require((entry["kind"] == "motif") == ("authored_motif_key" in entry),
                    "motif asset key")
    if session["stage"] in ("reveal", "naming", "archive", "completed"):
        require(job is not None and job["status"] == "succeeded" and
                layer is not None and layer["status"] == "ready", "finished plate is not ready")
    for mapping in record["rendering_evidence"]:
        refs(mapping["evidence_refs"])
    require(len({m["field"] for m in record["rendering_evidence"]}) ==
            len(record["rendering_evidence"]), "duplicate rendering field mapping")
    approval = record["approval"]
    if approval:
        require(approval["contribution_id"] == session["active_contribution_id"], "approval target")
        require(approval["scope"] != "fixture_only" or "sample" in record, "fixture approval on live data")
    return components


def check_rendering(record):
    require({o["slot"] for o in record["origins"]} == {"A", "B"}, "both origin stories required")
    require((record["publication_state"] == "sample_only") == ("sample" in record),
            "sample cannot imply real publication approval")
    if record["food_image"]["provenance"] == "fixture_placeholder":
        require(record["publication_state"] == "sample_only", "placeholder is sample-only")
    for origin in record["origins"]:
        if "listener" in origin:
            require(origin["listener"]["slot"] != origin["slot"], "origin listener is not partner")
    details = index_unique(record["food_details"])
    require({d["source_slot"] for d in details.values()} == {"A", "B"}, "both food contributions required")
    index_unique(record["story_traces"])
    for trace in record["story_traces"]:
        require(trace["component_id"] in details and
                details[trace["component_id"]]["source_slot"] == trace["source_slot"], "trace food attribution")
        require(trace["source_slot"] != trace["listener_slot"], "trace listener is not partner")
        require((trace["kind"] == "motif") == ("authored_motif_key" in trace), "trace motif asset")
        require((trace["wording"] == "quotation") == ("quoted_slot" in trace), "trace quote attribution")


def check_projection(private, public):
    require(public["publication_state"] in ("sample_only", "approved"), "withdrawn rendering cannot be released")
    approval = private["approval"]
    require(approval is not None, "rendering has no approval snapshot")
    require(approval["contribution_id"] == public["id"] and
            approval["rendering_revision"] == public["revision"], "approval revision/target")
    require(set(approval["decisions"].values()) == {"approved"}, "both approvals required")
    require((approval["scope"] == "fixture_only") == (public["publication_state"] == "sample_only"),
            "fixture approval used for public release")
    require(private["image_job"]["status"] == "succeeded" and
            private["story_layer"]["status"] == "ready", "unfinished/review output cannot be approved")
    require(private["image_job"]["asset"] == public["food_image"], "wrong image projection")
    require([{k: v for k, v in component.items() if k != "evidence_refs"}
             for component in private["image_job"]["composition"]["components"]] == public["food_details"],
            "food detail projection drift")
    expected = [{k: v for k, v in entry.items() if k != "evidence_refs"}
                for entry in private["story_layer"]["entries"]]
    require(expected == public["story_traces"], "public traces differ from approved layer")
    mappings = {m["field"]: m["evidence_refs"] for m in private["rendering_evidence"]}
    segments = {s["id"]: s for s in private["segments"]}
    turns = {t["id"]: t for t in private["turns"]}
    fields = {"combination_explanation": (public["combination_explanation"], "interpretation", None, "meal_memory")}
    for origin in public["origins"]:
        fields[f'origins.{origin["slot"]}.summary'] = (origin["summary"], origin["wording"], origin["slot"], "meal_memory")
        if "listener" in origin:
            listener = origin["listener"]
            fields[f'origins.{origin["slot"]}.listener'] = (listener["text"], listener["wording"], listener["slot"], "listening")
    for trace in public["story_traces"]:
        fields[f'story_traces.{trace["id"]}'] = (trace["text"], trace["wording"], None, None)
        entry = next(e for e in private["story_layer"]["entries"] if e["id"] == trace["id"])
        require(mappings.get(f'story_traces.{trace["id"]}') == entry["evidence_refs"], "trace mapping drift")
    require(set(fields) == set(mappings), "rendering evidence coverage")
    for field, (text, wording, slot, kind) in fields.items():
        evidence = [segments[e["segment_id"]] for e in mappings[field]]
        if slot:
            require(any(turns[s["turn_id"]]["slot"] == slot and
                        turns[s["turn_id"]]["kind"] == kind for s in evidence), "origin attribution drift")
        if wording == "quotation":
            require(any(s["text_basis"] == "verbatim_transcript" and text in s["text"] and
                        (slot is None or turns[s["turn_id"]]["slot"] == slot) for s in evidence),
                    "public quotation lacks exact verbatim evidence")


def check_selection(state, private, renderings):
    require(state["active_contribution_id"] == private["session"]["active_contribution_id"],
            "browsing replaced own contribution")
    archive = state["selected_archive_id"]
    require(archive is None or archive != state["active_contribution_id"], "own plate selected as archive")
    if state["view"] == "archive":
        require(private["session"]["physical_naming"] == "completed", "archive before naming")
        require(private["session"]["capture_state"] == "stopped", "archive while capture is on")
        require(archive in renderings, "archive selection missing")
        require(renderings[archive]["publication_state"] in ("sample_only", "approved"), "archive withdrawn")
        require(state["keepsake_target_id"] is None, "archive QR is ambiguous")
    else:
        require(archive is None, "own view retains archive selection")
        require(state["keepsake_target_id"] in (None, state["active_contribution_id"]), "wrong keepsake")
    note = state["note"]
    if note:
        expected = archive if state["view"] == "archive" else state["active_contribution_id"]
        require(note["contribution_id"] == expected, "stale note target")
        require(note["view"].startswith("archive_") == (state["view"] == "archive"), "wrong note view")
        if "component_id" in note:
            require(note["component_id"] in {d["id"] for d in renderings[expected]["food_details"]},
                    "unknown note component")


def validate(record):
    shape(record, SCHEMA)
    if record["record_kind"] == "private_encounter":
        check_private(record)
    elif record["record_kind"] == "contribution_rendering":
        check_rendering(record)


def completion_guard(command, encounter):
    """Validate command identity/revision; leave capture flush and mutation to the app."""
    validate(command)
    require(command["record_kind"] == "complete_turn", "wrong command kind")
    session = encounter["session"]
    require(command["session_id"] == session["id"], "command belongs to another session")
    turn = next((t for t in encounter["turns"] if t["id"] == command["turn_id"]), None)
    require(turn is not None, "command references unknown turn")
    for item in encounter["turns"]:
        completed = item["completion"]
        if completed and completed["request_id"] == command["request_id"]:
            require(item["id"] == command["turn_id"] and completed["action"] == command["action"] and
                    completed["session_revision"] == command["expected_session_revision"] + 1,
                    "request ID reused for another command")
            return "replay"
    require(command["expected_session_revision"] == session["revision"], "stale completion command")
    require(session["active_turn_id"] == turn["id"] and turn["status"] == "active",
            "command is not for active turn")
    return "accept"


def check_update(previous, updated):
    """Check immutable evidence and frozen job inputs across accepted snapshots."""
    validate(previous)
    validate(updated)
    require(previous["session"]["id"] == updated["session"]["id"], "update changed session")
    require(updated["session"]["revision"] > previous["session"]["revision"], "stale session update")
    if previous["session"]["active_contribution_id"]:
        require(previous["session"]["active_contribution_id"] == updated["session"]["active_contribution_id"],
                "saved contribution replaced")
    old_segments = {s["id"]: s for s in previous["segments"]}
    new_segments = {s["id"]: s for s in updated["segments"]}
    require(all(new_segments.get(key) == value for key, value in old_segments.items()),
            "finalized evidence mutated")
    old_job, new_job = previous["image_job"], updated["image_job"]
    if old_job:
        require(new_job is not None, "image job discarded")
        for key in ("id", "session_id", "meal_input", "request_key", "composition"):
            require(old_job[key] == new_job[key], "frozen image job replaced")
        if old_job["status"] == "succeeded":
            require(old_job["asset"] == new_job["asset"] and new_job["status"] == "succeeded",
                    "finished image changed")
    old_layer, new_layer = previous["story_layer"], updated["story_layer"]
    if old_layer and new_layer != old_layer:
        require(new_layer is not None and new_layer["id"] == old_layer["id"] and
                new_layer["input"]["revision"] > old_layer["input"]["revision"],
                "stale story-layer result")
        old_approval, new_approval = previous["approval"], updated["approval"]
        require(new_approval is None or old_approval is None or
                new_approval["rendering_revision"] > old_approval["rendering_revision"],
                "changed story reused rendering approval")


def main():
    files = sorted((ROOT / "v1/fixtures").rglob("*.json"))
    records = {p.relative_to(ROOT / "v1/fixtures").as_posix(): json.loads(p.read_text()) for p in files}
    for record in records.values():
        validate(record)
    private = records["private/fish-maggi.json"]
    public = records["renderings/fish-maggi.json"]
    renderings = {r["id"]: r for r in records.values() if r["record_kind"] == "contribution_rendering"}
    check_projection(private, public)
    for record in records.values():
        if record["record_kind"] == "table_selection":
            check_selection(record, private, renderings)
    from cases import run_cases
    count = run_cases(private, public, records, renderings)
    print(f"PASS: {len(files)} fixtures; {count} invariant and acceptance cases. No providers called.")


if __name__ == "__main__":
    main()
