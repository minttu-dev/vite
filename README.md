# @minttu/style-vite

Vite plugin for Minttu CSS framework integration.

## Overview

The @minttu/style-vite plugin provides automatic compilation and optimization of Minttu stylesheets within Vite-based projects. It eliminates the need for explicit build tasks by integrating directly into Vite's build pipeline.

## Architecture

The plugin leverages Vite's virtual module system and plugin hooks to provide:

- Configuration-driven style compilation from Minttu core
- On-demand CSS generation during development
- Automatic hot reloading when style configurations change
- Production optimization with minification and tree-shaking
- Integration with Fresh 2 and other Vite-based frameworks

## Installation

```bash
deno add @minttu/style-vite
```

## Usage

Add the plugin to your Vite configuration:

```typescript
import { defineConfig } from "vite";
import minttuStyles from "@minttu/style-vite";

export default defineConfig({
  plugins: [
    minttuStyles(),
  ],
});
```