import * as pulumi from "@pulumi/pulumi";
import { createSpannerInstance, loadInstanceDefinitions } from "./spanner";

const instanceDefinitions = loadInstanceDefinitions();

if (instanceDefinitions.length === 0) {
    pulumi.log.info("No Spanner instances defined under config key spanner:instances.");
}

const spannerResources: Record<string, ReturnType<typeof createSpannerInstance>> = {};
for (const definition of instanceDefinitions) {
    spannerResources[definition.logicalName] = createSpannerInstance(definition);
}

export const spannerInstanceResourceIds = Object.fromEntries(
    Object.entries(spannerResources).map(([logicalName, resource]) => [logicalName, resource.id]),
);

export const spannerInstanceNames = Object.fromEntries(
    Object.entries(spannerResources).map(([logicalName, resource]) => [logicalName, resource.name]),
);
