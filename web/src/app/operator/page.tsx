import type { Metadata } from "next";
import { PageHeading } from "../../components/page-heading";

export const metadata: Metadata = { title: "Operator" };

export default function OperatorPage() {
  return (
    <>
      <PageHeading eyebrow="Operator shell · sample data" title="Local setup">
        <p>This page is a development placeholder with no authentication or administrative actions. It must not be used as a production operator interface.</p>
      </PageHeading>
      <dl className="capability-list">
        <div><dt>Content</dt><dd>Static, fictional sample data</dd></div>
        <div><dt>Microphone and transcription</dt><dd>Not connected</dd></div>
        <div><dt>Interpretation and image generation</dt><dd>Not connected</dd></div>
        <div><dt>Sessions, storage, and publication</dt><dd>Not connected</dd></div>
        <div><dt>Operator authentication</dt><dd>Not implemented</dd></div>
      </dl>
    </>
  );
}
