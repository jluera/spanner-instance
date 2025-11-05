import * as pulumi from "@pulumi/pulumi";
import * as gcp from "@pulumi/gcp";

type Input<T> = pulumi.Input<T>;
type AutoscalingConfig = gcp.types.input.spanner.InstanceAutoscalingConfig;

export type SpannerInstanceEdition = "STANDARD" | "ENTERPRISE";
export type SpannerInstanceType = "PROVISIONED" | "FREE_INSTANCE";

export interface RawSpannerInstanceConfig {
    displayName?: Input<string>;
    name?: Input<string>;
    config: Input<string>;
    edition?: Input<SpannerInstanceEdition>;
    instanceType?: Input<SpannerInstanceType>;
    processingUnits?: Input<number>;
    /**
     * Alias for nodeCount; supported to keep YAML intuitive.
     */
    nodes?: Input<number>;
    nodeCount?: Input<number>;
    autoscalingConfig?: Input<AutoscalingConfig>;
    labels?: Input<Record<string, Input<string>>>;
    project?: Input<string>;
    /**
     * Optional Pulumi import identifier (project/instanceId) to adopt
     * an existing instance.
     */
    importId?: string;
    /**
     * Additional properties to ignore when managing imported resources.
     */
    ignoreChanges?: string[];
}

export interface LoadedSpannerInstanceDefinition {
    logicalName: string;
    args: gcp.spanner.InstanceArgs;
    importId?: string;
    ignoreChanges: string[];
}

const CONFIG_NAMESPACE = "spanner";
const CONFIG_KEY = "instances";

export function loadInstanceDefinitions(): LoadedSpannerInstanceDefinition[] {
    const cfg = new pulumi.Config(CONFIG_NAMESPACE);
    const raw = cfg.getObject<Record<string, RawSpannerInstanceConfig>>(CONFIG_KEY) ?? {};

    return Object.entries(raw)
        .filter(([, value]) => value != null)
        .map(([logicalName, value]) => normalizeInstanceConfig(logicalName, value!))
        .sort((a, b) => a.logicalName.localeCompare(b.logicalName));
}

export function createSpannerInstance(
    definition: LoadedSpannerInstanceDefinition,
    opts?: pulumi.CustomResourceOptions,
): gcp.spanner.Instance {
    const baseOptions: pulumi.CustomResourceOptions = {
        protect: true,
        import: definition.importId,
        ignoreChanges: definition.ignoreChanges.length ? definition.ignoreChanges : undefined,
    };
    const merged = pulumi.mergeOptions(baseOptions, opts);
    return new gcp.spanner.Instance(definition.logicalName, definition.args, merged);
}

function normalizeInstanceConfig(
    logicalName: string,
    raw: RawSpannerInstanceConfig,
): LoadedSpannerInstanceDefinition {
    if (!raw.config) {
        throw new Error(`Spanner instance "${logicalName}" is missing required field "config".`);
    }

    const instanceName = raw.name ?? logicalName;
    const numNodes = raw.nodeCount ?? raw.nodes;

    if (raw.processingUnits != null && numNodes != null) {
        throw new Error(
            `Spanner instance "${logicalName}" cannot specify both "processingUnits" and "nodes/nodeCount".`,
        );
    }

    const instanceType = raw.instanceType;
    const edition =
        instanceType === "FREE_INSTANCE"
            ? undefined
            : raw.edition;

    const displayName = raw.displayName ?? instanceName;

    const args: gcp.spanner.InstanceArgs = {
        name: instanceName,
        displayName,
        config: raw.config,
        edition,
        instanceType,
        processingUnits: raw.processingUnits,
        numNodes,
        autoscalingConfig: raw.autoscalingConfig,
        labels: raw.labels,
        project: raw.project,
    };

    const ignoreSet = new Set<string>(raw.ignoreChanges ?? []);
    if (raw.importId) {
        if (edition === undefined && raw.edition !== undefined) {
            ignoreSet.add("edition");
        }
        if (args.processingUnits === undefined) {
            ignoreSet.add("processingUnits");
        }
        if (args.numNodes === undefined) {
            ignoreSet.add("numNodes");
        }
        if (!args.autoscalingConfig) {
            ignoreSet.add("autoscalingConfig");
        }
        if (!raw.displayName) {
            ignoreSet.add("displayName");
        }
        if (!args.labels) {
            ignoreSet.add("labels");
        }
    }

    return {
        logicalName,
        args,
        importId: raw.importId,
        ignoreChanges: Array.from(ignoreSet),
    };
}
