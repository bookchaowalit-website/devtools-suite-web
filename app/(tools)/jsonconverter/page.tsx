"use client";

import { JsonConverterWorkspace } from "@/components/json-converter-workspace";
import { ToolIntro, Workbench } from "@/components/workbench";

export default function JsonConverterTool() {
  return (
    <Workbench>
      <ToolIntro title="JSON Converter" summary="Format or minify JSON, and convert simple documents between JSON and YAML." />
      <JsonConverterWorkspace />
    </Workbench>
  );
}
