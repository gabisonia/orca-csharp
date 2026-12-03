# C# for Orca

A C# editor and Solution Explorer for [Orca Desktop](https://orca.dev/). Open a folder, jump to a C# symbol, and inspect implementations and references inline. The editor uses CodeMirror with Light Modern and Dark Modern colors. A local Roslyn language server provides completion, signature help, diagnostics, formatting, and navigation.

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

1. Open a local workspace in Orca and select **Solution Explorer** in the right sidebar. A single solution opens automatically. Expand a solution to browse the logical folders and solution items defined in its `.sln` or `.slnx` file. When the workspace contains several solutions, each has its own tree. You can also filter to one solution. Projects outside all those solutions appear at the root. In a workspace without a solution, the projects appear at the root.
2. Expand a project and open a C# file. The tree uses the project's evaluated compile items, including linked files inside the workspace. Use **Refresh** after adding files or editing a project.
3. Select the **C#** view if Orca shows Source. The editor connects automatically when the tab's contents match exactly one saved C# file. When the path is ambiguous, **Connect this file** lets you confirm it. The editor finds the nearest project that compiles the file and uses its smallest containing solution by C# project count. An applicable solution selected in the explorer takes precedence. Navigation carries that context into the destination tab.

Use **Reveal Active File** to select the connected C# file in its logical project folder. **Collapse All** leaves solution roots open. Project rows show loading progress and offer **Retry** if evaluation fails.

Expand a project’s **Dependencies** node to browse its project, package, and framework references. Restored packages show their resolved versions. The tree refreshes when NuGet writes new restore output.

The first tab in a solution starts Roslyn and prepares its declaration index. Other tabs share that process and navigation uses the live buffers, including unsaved edits.

## Quick Open

Click the magnifier in the editor or Solution Explorer. Type a filename or part of its path to search the open folder. Type `#` followed by a type or member name to search the active solution. Results show the declaring type or namespace and the file path. For broad symbol queries, refine the name to narrow the first 100 results. Use the arrow keys to select a result and Enter to open it.

![Quick Open showing three Greet methods with their declaring types and paths](docs/quick-open.png)

Syntax highlighting, commenting, and editing also work for standalone `.cs` and `.csx` files. If Roslyn underlines types from referenced projects in a fresh checkout, run `dotnet restore <project-or-solution>` in the workspace. The editor reloads the restored references and checks open buffers again, including unsaved edits. Go to Implementation resolves the selected C# symbol in the connected solution, including interface implementations and concrete overrides. Namespace names have no implementations. The plugin pins csharp-ls in [the .NET tool manifest](server/dotnet-tools.json).

## Editor shortcuts

In a C# project file, type `.` or `?.` after a receiver to see its available members. Keep typing to narrow the list, then press Enter or click a suggestion to insert it.

| Action | Shortcut |
| --- | --- |
| Complete at cursor | Ctrl+Space |
| Quick Open from the editor | Cmd/Ctrl+P |
| Go to definition | F12 or Cmd/Ctrl+click |
| Peek definition | Alt+F12 |
| Go to implementation | Cmd/Ctrl+F12 |
| Peek references | Shift+F12 |
| Show signature help | Cmd/Ctrl+Shift+Space |
| Format document | Shift+Alt+F |
| Toggle line comment | Cmd/Ctrl+/ |

Right-click a symbol or open the **•••** menu for editor actions. A single definition or implementation opens at its exact source range. Multiple implementations open inline, grouped by source file with their declaring type and line number. Up and Down preview the selected result. Click or press Enter to jump, or Escape to return to the editor. Peek Definition opens the preview even for a single result.

## Feature coverage

The plugin covers source navigation, Solution Explorer, completion, hover and signature help, diagnostics, formatting, and commenting. Rename Symbol, lightbulb code actions, test discovery, debugging, and NuGet management are outside the current release.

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
