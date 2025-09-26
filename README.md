# @minttu/vite

Vite plugin for Minttu CSS framework integration.

## Overview

Provides seamless CSS import resolution for Minttu styles with automatic build management. The plugin resolves `@import "minttu"` statements and serves minified CSS files with on-demand building when needed.

## Features

- Automatic import resolution for Minttu CSS modules
- On-demand building of missing CSS files
- Minified CSS delivery for optimal performance
- Server-side rendering compatibility with CSS inlining
- Hot module replacement support in development mode

## Installation

Add to your `deno.json` imports:

```json
{
  "imports": {
    "@minttu/vite": "./packages/minttu/vite/mod.ts"
  }
}
```

## Configuration

```typescript
import { defineConfig } from "vite";
import { fresh } from "@fresh/plugin-vite";
import { minttu } from "@minttu/vite";

export default defineConfig({
  plugins: [
    fresh(),
    minttu({
      development: true,
    }),
  ],
});
```

## Usage

Import Minttu styles in CSS files:

```css
@import "minttu";
@import "minttu/components";
@import "minttu/base";
```

Supported import paths map to minified CSS files:
- `minttu` → `minttu.min.css`
- `minttu/base` → `base.min.css`
- `minttu/components` → `components.min.css`
- `minttu/layout` → `layout.min.css`
- `minttu/tokens` → `tokens.min.css`
- `minttu/scale` → `scale.min.css`
