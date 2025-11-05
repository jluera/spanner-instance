# Pulumi Spanner Deployment Plan

## 1. Architecture Plan
- **Tech stack**: Pulumi TypeScript with `@pulumi/gcp` for Cloud Spanner, compiled under the repo’s existing Node/npm + `tsconfig.json`. Stack-specific settings live in `Pulumi.<stack>.yaml`, keeping per-project separation (one Pulumi stack per GCP project, each with its own `gcp:project` and Spanner config).
- **Module layout**: `index.ts` stays as the stack entry point and only orchestrates config loading plus helper calls. A new `spanner.ts` module provides (a) config typing/normalization, (b) a `createSpannerInstance` function that wraps `new gcp.spanner.Instance`, and (c) reusable defaults (protect, ignore lists).
- **Configuration strategy**: Define a `spanner:instances` map keyed by logical name. Each value accepts all `gcp.spanner.Instance` properties we need (displayName, name, edition, config, processingUnits, nodes, autoscalingConfig, instanceType, labels, project). The helper enforces mutually exclusive options (e.g., omit `edition` when `instanceType` is `FREE_INSTANCE`, require either nodes or processingUnits unless autoscaling). Arbitrary extra properties are rejected so Pulumi surface area is explicit.
- **Import & protect handling**: Support optional `importId` per instance. When set, we pass it into `pulumi.import`, compose `ignoreChanges` to skip unsupported/unknown fields, and document that additional ignores can be configured. All instances set `protect: true` by default, requiring a conscious toggle before deletes. For imported instances, we never force replacements; unsupported settings are ignored via `ignoreChanges`.
- **Outputs & safety**: Emit a concise mapping of logical names to instance self-links for downstream automation. No secrets are logged. Rely on Pulumi previews plus TypeScript compile-time checks; no custom runtime validation beyond guarding mutually exclusive options.

## 2. Structured Todo List
- **Phase 1: Baseline cleanup**
  - Capture current state (bucket only) and remove the placeholder bucket resource from `index.ts`.
  - Create `spanner.ts` with scaffolding: exported types for raw config objects and normalized inputs.
- **Phase 2: Config handling**
  - Implement config fetcher in `spanner.ts` that reads `pulumi.Config("spanner")`, validates structure, and normalizes nodes/processingUnits/autoscaling settings.
  - Encode edition/type rules and default ignores for imported instances.
- **Phase 3: Resource creation**
  - Build `createSpannerInstance` that consumes normalized config, applies `protect: true`, optional `import` and `ignoreChanges`, and returns the `Instance`.
  - Expose helper to produce a deterministic output map (logical name -> resource).
- **Phase 4: Stack wiring**
  - Update `index.ts` to call the config loader, loop through instances, invoke the helper, and register outputs.
  - Replace README note (if needed) with instructions for configuring stacks, including per-project stacks.
- **Phase 5: Sample stack config**
  - Populate `Pulumi.pulumi-devops.yaml` with a realistic sample instance using autoscaling, labels, and import placeholder.
  - Run `npx tsc --noEmit` to sanity-check the updated TypeScript.

## 3. Session Recovery Notes
- **Project state**: Repo already has `AGENTS.md` instructions and a Pulumi project that currently deploys a demo GCS bucket from `index.ts`. `spanner.ts` does not exist yet. Stack config (`Pulumi.pulumi-devops.yaml`) only defines `gcp:project`.
- **Key decisions**: Use TypeScript interfaces to formalize supported Spanner options, store instance definitions under `spanner:instances`, force `protect: true` for every instance, and offer optional `importId` plus default `ignoreChanges` for imported resources to avoid Pulumi drifting on unsupported fields.
- **Resume steps**: Start Phase 1—remove the bucket from `index.ts` and create the `spanner.ts` scaffolding. Then implement config normalization, followed by resource creation logic, and finally update stack wiring and sample config. If the session stops, reopen `plan.md` and continue at the earliest incomplete phase listed above.
