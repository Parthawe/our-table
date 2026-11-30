"""Small positive/negative cases for the adopted flow, with no runtime dependencies."""

from copy import deepcopy


def run_cases(private, public, records, renderings):
    from validate import (check_projection, check_selection, check_update,
                          completion_guard, validate)
    count = 0

    def rejects(name, check):
        nonlocal count
        try:
            check()
        except ValueError:
            count += 1
            return
        raise AssertionError(f"should reject: {name}")

    def mutate(source, change):
        record = deepcopy(source)
        change(record)
        return record

    def invalid(name, change):
        rejects(name, lambda: validate(mutate(private, change)))

    invalid("capture after listening", lambda r: r["session"].update(capture_state="active"))
    invalid("capture during icebreaker", lambda r: r["session"].update(stage="icebreaker"))
    invalid("archive before naming", lambda r: r["session"].update(physical_naming="not_yet"))
    invalid("image gets listening input", lambda r: r["image_job"]["meal_input"]["segment_ids"].append(r["segments"][2]["id"]))
    invalid("late image attached to next session", lambda r: r["image_job"].update(session_id="another-session"))
    invalid("meal revision drift", lambda r: r["story_layer"]["input"].update(meal_input_revision=2))
    invalid("wrong source slot", lambda r: r["story_layer"]["entries"][0]["evidence_refs"][0].update(slot="B"))
    invalid("listener is storyteller", lambda r: r["story_layer"]["entries"][0].update(listener_slot="A"))
    invalid("story omits listening evidence", lambda r: r["story_layer"]["entries"][0].update(evidence_refs=[
        {"segment_id":r["segments"][0]["id"],"slot":"A"},
        {"segment_id":r["segments"][1]["id"],"slot":"B"}]))
    invalid("invented verbatim quote", lambda r: r["story_layer"]["entries"][0].update(wording="quotation"))
    invalid("synthetic paraphrase quoted", lambda r: r["story_layer"]["entries"][0].update(wording="quotation", quoted_slot="A"))
    invalid("unfinished listening", lambda r: r["turns"][3].update(status="pending", completion=None))
    invalid("out-of-order segments", lambda r: r["segments"][0].update(sequence=2))
    invalid("participant identity added", lambda r: r["session"].update(participant_name="Example"))
    invalid("audio asset added", lambda r: r.update(audio_url="sample://audio"))
    invalid("unreviewed mismatch", lambda r: r["story_layer"]["review_reasons"].append("Later evidence conflicts with the image."))
    invalid("duplicate completion request", lambda r: r["turns"][1]["completion"].update(request_id="sample-done-1"))
    rejects("private evidence leaks into rendering", lambda: validate(mutate(public, lambda r: r.update(segments=private["segments"]))))
    rejects("fictional record claims approval", lambda: validate(mutate(records["renderings/fictional-soup-bread.json"], lambda r: r.update(publication_state="approved"))))
    rejects("one approval missing", lambda: check_projection(mutate(private, lambda r: r["approval"]["decisions"].update(B="pending")), public))
    rejects("stale approved revision", lambda: check_projection(private, mutate(public, lambda r: r.update(revision=2))))
    rejects("public quote from paraphrase", lambda: check_projection(private, mutate(public, lambda r: r["origins"][0].update(wording="quotation"))))
    rejects("fixture approval used live", lambda: check_projection(private, mutate(public, lambda r: r.update(publication_state="approved"))))
    rejects("public food label drift", lambda: check_projection(private, mutate(public, lambda r: r["food_details"][0].update(label="Invented food"))))

    # All text remains synthetic test data; this in-memory case models a verbatim adapter result.
    quoted = deepcopy(private)
    quoted["segments"][0]["text_basis"] = "verbatim_transcript"
    quoted["story_layer"]["entries"][0].update(wording="quotation", quoted_slot="A", text="wishing to be a chef")
    validate(quoted)
    count += 1
    rejects("quotation attributed to wrong speaker", lambda: validate(mutate(quoted, lambda r: r["story_layer"]["entries"][0].update(quoted_slot="B"))))

    selection = records["selection/archive-origins.json"]
    rejects("stale note from previous plate", lambda: check_selection(mutate(selection, lambda r: r["note"].update(contribution_id=public["id"])), private, renderings))
    rejects("browsing replaces saved result", lambda: check_selection(mutate(selection, lambda r: r.update(active_contribution_id=r["selected_archive_id"])), private, renderings))
    rejects("archive QR target ambiguous", lambda: check_selection(mutate(selection, lambda r: r.update(keepsake_target_id=public["id"])), private, renderings))
    rejects("archive before naming", lambda: check_selection(selection, mutate(private, lambda r: r["session"].update(physical_naming="not_yet")), renderings))

    # The sample command is an exact retry of the first already-completed turn.
    command = records["private/complete-turn-command.json"]
    assert completion_guard(command, private) == "replay"
    count += 1
    rejects("reused request with new action", lambda: completion_guard(mutate(command, lambda r: r.update(action="pass")), private))
    rejects("stale new Done command", lambda: completion_guard(mutate(command, lambda r: r.update(request_id="new-request")), private))
    rejects("command from another session", lambda: completion_guard(mutate(command, lambda r: r.update(session_id="another-session")), private))

    # A later story interpretation can change without touching the food image.
    revised = deepcopy(private)
    revised["session"]["revision"] += 1
    revised["story_layer"]["input"]["revision"] += 1
    revised["story_layer"]["entries"][1]["text"] = "B noticed that the father continued experimenting with meals for his family."
    revised["approval"] = None
    check_update(private, revised)
    assert revised["image_job"] == private["image_job"]
    count += 1
    stale_layer = deepcopy(revised)
    stale_layer["story_layer"]["input"]["revision"] = 1
    rejects("stale story-layer revision", lambda: check_update(private, stale_layer))
    rejects("reused approval after story change", lambda: check_update(private, mutate(revised, lambda r: r.update(approval=private["approval"]))))
    replacement = deepcopy(revised)
    replacement["image_job"]["id"] = "automatic-second-job"
    rejects("automatic extra image", lambda: check_update(private, replacement))
    changed_evidence = deepcopy(revised)
    changed_evidence["segments"][0]["text"] = "Changed after freezing."
    rejects("silent finalized evidence edit", lambda: check_update(private, changed_evidence))

    # Warm-up holds no evidence or jobs and can never be a composition source.
    warmup = deepcopy(private)
    warmup["session"].update(revision=1, stage="icebreaker", physical_naming="not_yet", active_contribution_id=None)
    for turn in warmup["turns"]:
        turn.update(status="pending", completion=None)
    warmup.update(segments=[], image_job=None, story_layer=None, approval=None, rendering_evidence=[])
    validate(warmup)
    count += 1
    active = deepcopy(warmup)
    active["session"].update(stage="meal_memory", active_turn_id=active["turns"][0]["id"], capture_permission="granted", capture_state="active")
    active["turns"][0]["status"] = "active"
    validate(active)
    assert completion_guard(command, active) == "accept"
    count += 1
    rejects("capture permission missing", lambda: validate(mutate(active, lambda r: r["session"].update(capture_permission="not_requested"))))
    pass_command = mutate(command, lambda r: r.update(action="pass", request_id="sample-pass"))
    assert completion_guard(pass_command, active) == "accept"
    count += 1

    # Job submission happens after the two memories and before the listening turns.
    in_flight = deepcopy(private)
    in_flight["session"].update(revision=3, stage="listening", active_turn_id=in_flight["turns"][2]["id"], physical_naming="not_yet", active_contribution_id=None)
    for index, turn in enumerate(in_flight["turns"][2:]):
        turn.update(status="active" if index == 0 else "pending", completion=None)
    in_flight.update(segments=in_flight["segments"][:2], story_layer=None, approval=None, rendering_evidence=[])
    in_flight["image_job"].update(status="running", asset=None)
    validate(in_flight)
    check_update(in_flight, private)
    count += 1
    failed = mutate(in_flight, lambda r: r["image_job"].update(status="failed", failure_code="sample-provider-failure"))
    validate(failed)
    count += 1
    waiting = deepcopy(private)
    waiting["session"].update(stage="waiting_for_plate", physical_naming="not_yet", active_contribution_id=None)
    waiting["image_job"].update(status="running", asset=None)
    waiting["approval"] = None
    validate(waiting)
    count += 1
    review = deepcopy(waiting)
    review["story_layer"].update(status="needs_review", review_reasons=["Synthetic conflict requires operator review."])
    validate(review)
    count += 1
    return count
