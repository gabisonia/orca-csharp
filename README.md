# C# for Orca

A C# editor and Solution Explorer for Orca Desktop. Browse a solution, complete a member from another project, and inspect references inline. The editor uses CodeMirror with Light Modern and Dark Modern colors. A local Roslyn language server provides completion, signature help, diagnostics, formatting, and navigation.

![Peek References showing the callers of a C# method, with Solution Explorer on the right](docs/peek-references.png)

## Install from source

You need Orca Desktop 1.4.285 or later with the `orca` CLI, Node.js 20 or later with npm, and the .NET 10 SDK to build and run the Roslyn host.

```sh
git clone https://github.com/gabisonia/orca-csharp.git
cd orca-csharp
npm ci
npm run build
npm run setup:server
orca plugin install ./dist/csharp --json
```

Run the approval command printed by Orca to enable the plugin. The worker uses workspace access to find projects and open source files in Orca tabs. Opening C# files and expanding projects can evaluate MSBuild configuration on your machine, so open projects you trust.

## Open a project file

1. Open a local workspace in Orca and select **Solution Explorer** in the right sidebar. A single solution opens automatically. When several solutions exist, the explorer shows all projects. You can filter the tree to a particular solution. In a workspace without a solution, the projects appear at the root.
2. Expand a project and open a C# file. The tree uses the project's evaluated compile items, including linked files inside the workspace. Use **Refresh** after adding files or editing a project.
3. Select the **C#** view if Orca shows Source. Click **Connect this file** and confirm the workspace-relative path. Orca supplies the tab's text without its path, so check the suggestion when files have identical contents. The editor finds the nearest project that compiles the file and uses its smallest containing solution by C# project count. A solution selected in the explorer takes precedence when it contains the file. Navigation between files carries the originating solution with it.

While you read a C# tab that matches one workspace file, the plugin loads its solution and prepares Roslyn in the background. File confirmation connects the live editor buffer, including unsaved edits.

Syntax highlighting, commenting, and editing also work for standalone `.cs` and `.csx` files. For cross-project features, restore the solution's NuGet dependencies. Go to Implementation resolves the selected C# symbol in the connected solution, including interface implementations and concrete overrides. Namespace names have no implementations. The plugin pins csharp-ls in [the .NET tool manifest](server/dotnet-tools.json).

## Editor shortcuts

| Action | Shortcut |
| --- | --- |
| Complete at cursor | Ctrl+Space |
| Go to definition | F12 |
| Go to implementation | Cmd/Ctrl+F12 |
| Peek references | Shift+F12 |
| Show signature help | Cmd/Ctrl+Shift+Space |
| Format document | Shift+Alt+F |
| Toggle line comment | Cmd/Ctrl+/ |

Right-click a symbol or open the **•••** menu for editor actions. If the tab is unconnected, confirm the current file. The dialog shows progress while Roslyn loads the solution and looks up the original symbol. When the current file matches the tab text, filtering for another path and clicking **open file** opens that file in Orca. When several implementations match, use Up and Down to preview them. Click a result or press Enter to open it. Escape returns to the editor. A newly opened destination needs its path confirmed once before Orca can select the exact symbol.

## Development

After installing the dependencies and restoring the language server, run the following from the repository root.

```sh
npx playwright-core install chromium
npm run build
npm test
orca plugin validate ./dist/csharp --json
orca plugin check ./dist/csharp --json
```

The tests exercise the packaged editor and worker against a two-project .NET fixture. To capture both palettes at normal and narrow widths, run `CSHARP_CAPTURE=1 npm test` in a POSIX shell. Screenshots are saved in `.orca/shots/`.

## License

The plugin uses the [MIT License](LICENSE). The build includes license notices for bundled dependencies in `dist/csharp/THIRD-PARTY-NOTICES.txt`.
