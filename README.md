# Turborepo — Learning Notes

A practical guide to understanding and working with **Turborepo**, based on building a monorepo with frontend applications, a Node.js backend, and reusable packages.

---

## 1. What is Turborepo?

Turborepo is a **build system orchestrator** for JavaScript and TypeScript monorepos.

Before understanding Turborepo, we need to understand a monorepo.

A monorepo is a single Git repository that contains multiple applications and packages.

For example, imagine an e-commerce platform:

- A customer-facing frontend.
- An admin dashboard.
- A Node.js backend.
- A payment service.
- Shared UI components.
- Shared configuration and utility packages.

Instead of maintaining separate Git repositories for each application, we can maintain them inside one repository.

However, managing multiple applications introduces problems:

- How do we build all applications?
- How do we ensure dependencies are built in the correct order?
- How do we avoid rebuilding unchanged packages?
- How do we share code between applications?
- How do we speed up CI/CD pipelines?

This is where Turborepo helps.

### What does Turborepo actually do?

Turborepo coordinates tasks across applications and packages.

Its important capabilities include:

1. **Task orchestration:** Runs tasks such as build, lint, test, and dev in the correct order.
2. **Dependency awareness:** Understands which packages depend on other packages.
3. **Parallel execution:** Runs independent tasks simultaneously.
4. **Caching:** Avoids repeating work when the inputs haven't changed.
5. **Remote caching:** Allows developers and CI pipelines to share cached build results.

**Important:** Turborepo is not a replacement for npm, pnpm, or Yarn. Those tools manage dependencies and workspaces. Turborepo orchestrates tasks across those workspaces.

---

## 2. Creating a Turborepo

The easiest way to create a new Turborepo is through the official starter command.

```bash
npx create-turbo@latest
```

This creates a starter repository with a predefined monorepo structure.

The starter typically includes:

- Frontend applications.
- A reusable UI package.
- Shared ESLint configuration.
- Shared TypeScript configuration.
- Turborepo configuration.

The exact starter structure can vary depending on the template and version.

---

## 3. Understanding the folder structure

A typical Turborepo structure looks like this:

```text
turborepo/
│
├── apps/
│   ├── web/
│   └── docs/
│
├── packages/
│   ├── ui/
│   ├── eslint-config/
│   └── typescript-config/
│
├── node_modules/
│
├── package.json
├── package-lock.json
└── turbo.json
```

The two most important directories are:

- `apps/`
- `packages/`

### 3.1 The apps directory

The `apps` directory contains independently runnable applications.

For example:

```text
apps/
├── web/
│   ├── app/
│   ├── public/
│   ├── package.json
│   └── tsconfig.json
│
├── docs/
│   ├── app/
│   ├── public/
│   ├── package.json
│   └── tsconfig.json
│
└── backend/
    ├── src/
    ├── package.json
    └── tsconfig.json
```

Each application has its own responsibilities.

| Application | Responsibility |
|---|---|
| web | Customer-facing frontend |
| docs | Documentation website |
| backend | Node.js/Express API |

An important concept is that applications can have their own dependencies and scripts.

For example, the backend may depend on Express, while the frontend may depend on Next.js.

They share the same repository but are still separate applications.

### 3.2 The packages directory

The `packages` directory contains reusable code and configurations.

Unlike applications, packages are generally not independently runnable products. They provide functionality that applications can consume.

For example:

```text
packages/
├── ui/
├── common/
├── eslint-config/
└── typescript-config/
```

Let's understand these packages.

#### A. UI package

The UI package contains reusable React components.

Imagine that both the `web` and `docs` applications need the same Button component.

Without a shared package, we might write the same component twice.

Instead, we can define it once.

`packages/ui/src/button.tsx`

```tsx
export function Button() {
  return (
    <button className="rounded bg-blue-500 px-4 py-2 text-white">
      Click me
    </button>
  );
}
```

The UI package exposes this component through its entry point.

`packages/ui/src/index.ts`

```ts
export { Button } from "./button";
```

Now the frontend applications can import the same component:

`apps/web/app/page.tsx`

```tsx
import { Button } from "@repo/ui";

export default function Home() {
  return <Button />;
}
```

`apps/docs/app/page.tsx`

```tsx
import { Button } from "@repo/ui";

export default function Docs() {
  return <Button />;
}
```

Both applications reuse the same implementation.

If we change the Button component inside `packages/ui`, the change can be consumed by both applications.

**Why is this useful?**

- Consistent UI across applications.
- No duplicated components.
- Changes are maintained in one place.
- Shared design systems become easier to maintain.

#### B. ESLint configuration package

`packages/eslint-config` contains shared linting rules.

Instead of defining linting rules independently in every application, we can maintain a common configuration and reuse it.

#### C. TypeScript configuration package

`packages/typescript-config` contains reusable TypeScript configurations.

For example, a frontend application and a backend application have different environments.

The frontend may need browser types, while the backend needs Node.js types.

Instead of repeating common compiler settings, we can define a base configuration and extend it.

#### D. Common package

This is a package we created ourselves.

It can contain values and utilities that multiple applications need.

For example:

```text
packages/
└── common/
    └── src/
        └── index.ts
```

We can put shared constants inside it:

```ts
export const BACKEND_URL = "http://localhost:3000";

export const API_VERSION = "v1";

export const NODE_ENV = process.env.NODE_ENV;
```

The backend and frontend can import these values instead of maintaining separate copies.

Be careful with environment-specific values: frontend code is bundled for the browser, so never expose secrets, database URLs, private API keys, or other server-only configuration through a shared package consumed by the frontend.

---

## 4. Understanding package.json

One of the most important files in a monorepo is `package.json`.

There isn't just one `package.json` in a Turborepo. The root, applications, and packages can all have their own manifests.

Each one has a different responsibility.

### 4.1 Root package.json

The root `package.json` manages the overall workspace.

A simplified example:

```json
{
  "name": "turborepo",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "build": "turbo build",
    "dev": "turbo dev",
    "lint": "turbo lint"
  },
  "devDependencies": {
    "turbo": "latest"
  }
}
```

Important fields:

- `private`: Prevents accidentally publishing the root workspace as an npm package.
- `workspaces`: Tells the package manager which directories belong to the workspace.
- `scripts`: Provides commands that run Turborepo tasks.
- `devDependencies`: Contains tools used across the repository.

The `workspaces` field is particularly important.

It tells the package manager that the applications and packages belong to the same workspace.

This allows us to install and reference internal packages.

### 4.2 Apps package.json

Every application can have its own `package.json`.

For example, `apps/backend/package.json`:

```json
{
  "name": "backend",
  "version": "1.0.0",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "esbuild src/index.ts --bundle --platform=node --outfile=dist/index.js",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^5.0.0",
    "@repo/common": "*"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/node": "^22.0.0",
    "esbuild": "^0.25.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

The important point is that an application declares the dependencies it needs.

Here, the backend depends on:

- Express.
- The shared common package.
- Build and development tools.

The `"*"` version shown for `@repo/common` is suitable for npm workspaces. With pnpm or Yarn, you will commonly see `"workspace:*"` instead.

### 4.3 Packages package.json

A package also has its own `package.json`.

For example:

`packages/common/package.json`

```json
{
  "name": "@repo/common",
  "version": "1.0.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts"
}
```

The `name` field is important because applications use it to import the package.

For example:

```ts
import { BACKEND_URL } from "@repo/common";
```

The package name acts as the import identifier.

The `main` and `types` fields describe the package entry point for consumers and tooling. Pointing these fields at TypeScript source is a source-consumption strategy; it assumes the consuming build tool can process TypeScript.

For a compiled package, these fields would instead point to generated JavaScript and declaration files in `dist`.

---

## 5. Understanding turbo.json

`turbo.json` is the central configuration file for Turborepo.

It tells Turborepo how to execute tasks across the workspace.

Example:

```json
{
  "$schema": "https://turborepo.dev/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {},
    "check-types": {}
  }
}
```

Let's understand the important properties.

### dependsOn

```json
"dependsOn": ["^build"]
```

This is one of the most important Turborepo concepts.

The `^` symbol means that the task should run in the dependencies of the current package first.

Imagine this dependency graph:

```text
backend
   |
   v
common
```

The backend depends on common.

If we run the backend build, Turborepo can build common first and then build the backend.

This prevents dependency-order problems.

### outputs

```json
"outputs": ["dist/**"]
```

This tells Turborepo which generated files should be cached.

For example, if a package generates:

```text
dist/
├── index.js
└── index.d.ts
```

Turborepo can cache those outputs.

If the task's inputs haven't changed, Turborepo can restore the cached outputs instead of running the build again.

### cache

```json
"cache": false
```

Disables caching for a task.

This is useful for development servers because they are long-running processes.

### persistent

```json
"persistent": true
```

Indicates that the task is expected to keep running, such as a development server.

### Running tasks

```bash
npx turbo build
npx turbo dev
npx turbo lint
```

Turborepo looks at the scripts defined in each workspace's `package.json` and coordinates their execution according to `turbo.json`.

---

## 6. Adding a Node.js application inside apps

Initially, the starter repository provides frontend applications.

But we can also add a backend application.

Create:

```text
apps/
└── backend/
    ├── src/
    │   └── index.ts
    ├── package.json
    └── tsconfig.json
```

Install the required dependencies in the backend workspace.

```bash
npm install express
npm install -D typescript @types/node @types/express tsx esbuild
```

A simple Express application:

`apps/backend/src/index.ts`

```ts
import express from "express";

const app = express();

app.get("/", (req, res) => {
  res.json({
    message: "Backend is running"
  });
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
```

We now have a Node.js application inside the monorepo.

### The initial difficulty

When working with TypeScript, we need to consider two separate things:

1. How TypeScript understands and checks our code.
2. How Node.js executes our application.

TypeScript source files have the `.ts` extension.

Node traditionally executes JavaScript files, not arbitrary TypeScript files.

For example:

```bash
node src/index.ts
```

Depending on the Node.js version and configuration, this can produce an error such as:

```text
ERR_UNKNOWN_FILE_EXTENSION: Unknown file extension ".ts"
```

We therefore need a development-time TypeScript runner or a compilation step.

For development, `tsx` is convenient:

```bash
npx tsx watch src/index.ts
```

For production, we can compile the application to JavaScript and execute the result with Node.

---

## 7. Creating a common package and importing it into the backend

Now let's solve a real monorepo problem.

Suppose multiple applications need the same backend URL, API version, or shared constants.

We don't want to define these values repeatedly.

Create:

```text
packages/
└── common/
    ├── src/
    │   └── index.ts
    └── package.json
```

`packages/common/src/index.ts`

```ts
export const BACKEND_URL = "http://localhost:3000";

export const API_VERSION = "v1";

export const APP_NAME = "My Application";
```

Add the package as a backend dependency.

`apps/backend/package.json`

```json
{
  "dependencies": {
    "@repo/common": "*"
  }
}
```

Install from the repository root:

```bash
npm install
```

Now import the constants:

```ts
import {
  BACKEND_URL,
  API_VERSION,
  APP_NAME
} from "@repo/common";

console.log(BACKEND_URL);
console.log(API_VERSION);
console.log(APP_NAME);
```

### Why can importing TypeScript source become difficult?

There are two separate concerns.

**Concern 1: TypeScript compilation boundaries**

Suppose the backend has this configuration:

```json
{
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist"
  },
  "include": ["src/**/*"]
}
```

The `rootDir` tells TypeScript where the source files for this compilation are expected to live.

If we import source files from `packages/common`, they are physically outside `apps/backend/src`.

Depending on the project configuration, TypeScript can report an error such as:

```text
File is not under 'rootDir'
```

This is a package-boundary and compilation-configuration issue.

`tsc` is not fundamentally preventing us from importing shared code. We need to decide whether the shared package is compiled independently or consumed directly from source.

**Concern 2: Node.js runtime execution**

Even if TypeScript can resolve the imported `.ts` file, plain Node.js may not know how to execute that TypeScript source.

This is the runtime problem behind the unknown file extension error.

We need a tool that can transform TypeScript into JavaScript before Node executes it.

---

## 8. Using esbuild to solve the compilation problem

Instead of building every small shared package independently with `tsc`, we can use esbuild to bundle the backend and its imported dependencies.

Install esbuild:

```bash
npm install -D esbuild
```

Use this command:

```bash
esbuild ./src/index.ts --bundle --platform=node --outfile=dist/index.js
```

Let's understand every part.

| Argument | Meaning |
|---|---|
| `esbuild` | Runs the esbuild compiler |
| `./src/index.ts` | Entry point of the backend |
| `--bundle` | Bundles imported modules into the output |
| `--platform=node` | Configures the build for Node.js |
| `--outfile=dist/index.js` | Writes the generated JavaScript file |

### What does bundling mean here?

Imagine the backend imports:

```ts
import { APP_NAME } from "@repo/common";
```

The backend entry point and the common package are separate files.

With bundling, esbuild follows the import and includes the required code in the generated output.

Conceptually:

```text
apps/backend/src/index.ts
          |
          | imports
          v
packages/common/src/index.ts
          |
          | esbuild bundles
          v
apps/backend/dist/index.js
```

Now Node.js executes:

```bash
node dist/index.js
```

Node executes JavaScript rather than trying to execute the original `.ts` files.

### Important distinction

esbuild is a transpiler and bundler. It does not perform full TypeScript type checking.

A good workflow is:

```bash
# Type checking
npx tsc --noEmit

# JavaScript compilation and bundling
npx esbuild ./src/index.ts --bundle --platform=node --outfile=dist/index.js

# Run the generated JavaScript
node dist/index.js
```

This gives us:

- Type safety through TypeScript.
- Fast compilation through esbuild.
- JavaScript output that Node can execute.

For production, remember that native Node.js dependencies, dynamic imports, assets, and runtime file paths may require additional esbuild configuration. Also, bundle only when it fits your application's deployment requirements.

---

## 9. Writing tsconfig.json for the Node.js application

Turborepo provides a shared TypeScript configuration package in its starter.

Instead of writing all compiler options from scratch, we can extend the base configuration.

For reference, the shared base configuration in the Turborepo TypeScript guide includes settings such as:

- `target`
- `esModuleInterop`
- `skipLibCheck`
- `strict`
- `isolatedModules`
- `module`
- `resolveJsonModule`

The exact settings can change with the starter version.

We can reuse that configuration in our backend.

`apps/backend/tsconfig.json`

```json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "types": ["node"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Understanding the important options

**extends**

```json
"extends": "@repo/typescript-config/base.json"
```

Reuses the shared TypeScript configuration.

This avoids repeating common settings across applications.

**target**

```json
"target": "ES2022"
```

Specifies the JavaScript language version TypeScript should target when it emits JavaScript.

In this setup, esbuild performs the actual JavaScript compilation, but the target is still useful for TypeScript's understanding of the project.

**module and moduleResolution**

```json
"module": "NodeNext",
"moduleResolution": "NodeNext"
```

These settings make TypeScript understand Node.js's modern module-resolution behavior, including ESM and CommonJS package rules.

They should be consistent with the package's actual module format.

**lib**

```json
"lib": ["ES2022"]
```

Specifies the JavaScript standard-library APIs available to TypeScript.

For a Node.js application, we generally don't need browser DOM types.

**types**

```json
"types": ["node"]
```

Makes Node.js type definitions available.

This is why we install:

```bash
npm install -D @types/node
```

**noEmit**

```json
"noEmit": true
```

Tells TypeScript not to generate JavaScript or declaration files.

We use TypeScript for checking and esbuild for generating the final JavaScript.

**include**

```json
"include": ["src/**/*"]
```

Limits the source files included in this TypeScript project to the backend's `src` directory.

**exclude**

```json
"exclude": ["node_modules", "dist"]
```

Avoids discovering dependencies and generated output as initial project inputs.

This is also useful for avoiding the earlier declaration-file overwrite problem.

### Why did include: ["src/**/*"] fix the earlier issue?

Previously, the backend configuration used:

```json
"include": ["."]
```

This was too broad. It could include generated files inside `dist`.

If TypeScript was also configured to emit declaration files, it could attempt to write a declaration file over an existing input file.

Restricting the source files to `src` and excluding `dist` prevents generated output from being treated as source input during normal project discovery.

---

## 10. How everything fits together

Our final simplified structure:

```text
turborepo/
│
├── apps/
│   ├── web/
│   │   └── package.json
│   │
│   └── backend/
│       ├── src/
│       │   └── index.ts
│       ├── dist/
│       │   └── index.js
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── ui/
│   │   ├── src/
│   │   └── package.json
│   │
│   ├── common/
│   │   ├── src/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── eslint-config/
│   │
│   └── typescript-config/
│       ├── base.json
│       └── package.json
│
├── package.json
└── turbo.json
```

The responsibilities are now clear:

| Component | Responsibility |
|---|---|
| Root package.json | Workspace and root scripts |
| Apps | Independently runnable applications |
| Packages | Shared code and configurations |
| Package.json inside each workspace | Dependencies, scripts, package metadata |
| turbo.json | Task orchestration and caching |
| TypeScript | Static type checking |
| esbuild | Fast TypeScript compilation and bundling |
| Node.js | Executes generated JavaScript |
| npm workspaces | Manages workspace dependencies |

### Example development and production workflow

Development:

```bash
npm run dev --workspace=backend
```

Production build:

```bash
npx turbo build
```

Run the compiled backend:

```bash
npm run start --workspace=backend
```

The exact commands depend on the scripts defined in each workspace.

---

## 11. Key takeaways

1. A monorepo is a repository containing multiple applications and packages.
2. Turborepo is a build system orchestrator, not a package manager.
3. `apps` contains runnable applications.
4. `packages` contains reusable code and configurations.
5. The UI package lets multiple applications share the same React components.
6. Every workspace can have its own `package.json`.
7. The root `package.json` defines workspace management and root scripts.
8. `turbo.json` defines task dependencies, caching, and orchestration.
9. `dependsOn: ["^build"]` ensures dependencies are built before their consumers.
10. TypeScript's `rootDir` and module resolution affect how code across packages is compiled and checked.
11. Node.js needs executable JavaScript unless a TypeScript execution mechanism is configured.
12. esbuild can bundle shared TypeScript source into a JavaScript output.
13. `tsc --noEmit` can still be used for type checking when esbuild handles compilation.

---

## 12. Useful references

- [Turborepo official documentation](https://turborepo.dev/docs)
- [Creating a Turborepo](https://turborepo.dev/docs/getting-started)
- [Turborepo TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript)
- [Turborepo repository structure](https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository)
- [Turborepo starter example](https://github.com/vercel/turborepo/tree/main/examples/basic)
- [esbuild documentation](https://esbuild.github.io/)

