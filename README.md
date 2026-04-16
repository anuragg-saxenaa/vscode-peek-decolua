# VSCode Peek

Peek at symbol definitions inline in the editor.

## Features

- **Peek Definition** (Shift+F12): View definition inline without leaving your position
- **Go To Definition** (F12): Jump directly to definition in a side panel

## Installation

```bash
npm install
npm run package
```

Then install the generated `.vsix` file in VSCode via "Install from VSIX".

## Usage

1. Open a code file
2. Place cursor on a symbol (function, class, variable)
3. Press Shift+F12 to peek at the definition
4. Press F12 to jump to definition

## Development

```bash
# Watch mode for development
npm run watch

# Package for distribution
npm run package
```

## License

MIT