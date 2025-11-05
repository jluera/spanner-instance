# Pulumi Spanner Instance Deployment

TypeScript Pulumi program that provisions and manages Google Cloud Spanner instances, including adopting existing instances into infrastructure-as-code with safe defaults.

## Overview

- Each Pulumi stack maps to a GCP project. Configure `gcp:project` per stack to target the correct project.
- Spanner instances are described under the `spanner:instances` configuration key. Every instance supports all `gcp.spanner.Instance` options exposed by `@pulumi/gcp`.
- Resources are created with `protect: true` so deletes require an explicit opt-out in Pulumi before running `pulumi destroy` or removing an instance.
- Imported instances can be managed by supplying an `importId` (format: `projects/<project>/instances/<instanceId>`). Unsupported or unmanaged fields can be skipped via `ignoreChanges`.

## Project Layout

```
.
├── index.ts                  # Stack entry point – loads config and registers instances
├── spanner.ts                # Helper module for config parsing and resource creation
├── Pulumi.<stack>.yaml       # Stack configuration (see Pulumi.pulumi-devops.yaml for an example)
├── package.json / tsconfig   # Node + TypeScript setup
└── AGENTS.md                 # Contributor guidance
```

## Configuration

Minimum required settings per stack:

```bash
pulumi config set gcp:project YOUR_PROJECT_ID
pulumi config set --path spanner:instances.primary.config regional-us-central1
pulumi config set --path spanner:instances.primary.displayName "Primary Instance"
pulumi config set --path spanner:instances.primary.instanceType PROVISIONED
pulumi config set --path spanner:instances.primary.edition ENTERPRISE
pulumi config set --path spanner:instances.primary.nodes 1
```

To adopt an existing instance:

```bash
pulumi config set --path spanner:instances.primary.importId projects/YOUR_PROJECT/instances/primary
pulumi up
```

Refer to `Pulumi.pulumi-devops.yaml` for a fuller configuration template covering autoscaling, labels, and free-tier instances.

## Running the Stack

```bash
npm install
pulumi stack select <stack>
npx tsc --noEmit
pulumi preview
pulumi up
```

The program exports two maps:

- `spannerInstanceResourceIds` – Logical instance key ➝ Pulumi resource ID (`projects/<project>/instances/<name>`).
- `spannerInstanceNames` – Logical instance key ➝ Cloud Spanner instance ID.
