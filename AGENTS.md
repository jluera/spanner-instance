# Repository Guidelines

## Project Structure & Module Organization
- `index.ts` holds the Pulumi program that defines the GCP Spanner-related infrastructure; add new resources here or split into modules under a future `src/` directory.
- `Pulumi.yaml` stores the project metadata, while stack-level values live in files such as `Pulumi.pulumi-devops.yaml`; never hard-code secrets in code.
- `tsconfig.json` enforces strict TypeScript compilation to `bin/`; delete `bin/` before committing to avoid stale builds.
- `node_modules/` is dependency output; run `npm install` after checkout and do not edit generated files manually.

## Build, Test, and Development Commands
- `npm install` installs the Pulumi and TypeScript SDKs defined in `package.json`.
- `npx tsc --noEmit` performs a type-check pass using the strict rules in `tsconfig.json`.
- `pulumi preview --stack <stack>` shows an execution plan; include a fresh diff in code reviews.
- `pulumi up --stack <stack>` applies changes; run only after review and confirmation.

## Coding Style & Naming Conventions
- Use 2-space indentation and keep TypeScript files under 200 lines when possible; extract helpers instead of nesting.
- Prefer explicit export types for Pulumi outputs and use lower-cased, hyphenated logical resource names (e.g., `spanner-instance-primary`).
- Store environment-specific values in Pulumi config (`pulumi config set project:spanner-instance <value>`); never commit `.pulumi` directories.

## Testing Guidelines
- Smoke-test each change with `pulumi preview`; treat failures as blocking bugs.
- When unit tests are added, place them in `__tests__/*.spec.ts` using `@pulumi/pulumi/testing` mocks to validate resource definitions.
- Aim for coverage of resource inputs, stack outputs, and guardrails such as retention policies or encryption flags.

## Commit & Pull Request Guidelines
- Follow Conventional Commit style (`feat:`, `fix:`, `chore:`) so Pulumi history stays searchable.
- Describe affected stack(s) and reference the preview command used in the pull request body.
- Attach screenshots or command output when modifying IAM, encryption, or networking controls, and list any new config keys.

## Security & Configuration Tips
- Keep secrets (database passwords, service-account keys) in encrypted Pulumi config and load them via `pulumi config set --secret`.
- Ensure `PULUMI_CONFIG_PASSPHRASE` or your organization key manager is set before running updates.
- Audit stack state in the Pulumi Service after each deployment to confirm resource diffs match expectations.
