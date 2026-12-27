# C# for Orca

A C# editor and Solution Explorer for [Orca Desktop](https://orca.dev/). Open a folder, jump to a C# symbol, and inspect implementations and references inline. The editor uses CodeMirror with Light Modern and Dark Modern colors. Roslyn supplies semantic highlighting, IntelliSense, import fixes, symbol rename, and navigation. Orca also provides panels for open-file diagnostics and tests.

![Peek References showing the callers of a C# method, with Solution Explorer on the right](docs/peek-references.png)

## Install C# for Orca

You need Orca Desktop 1.4.285 or later and the .NET 10 SDK. To install the published v0.18.1 release directly from GitHub, run this command.

```sh
orca plugin install gabisonia/orca-csharp@v0.18.1
```

The .NET 11 SDK and Microsoft.Testing.Platform support described below is newer than v0.18.1. Until the next release, [install from source](#install-from-source) to use it.

Review the workspace permissions, then run the approval command Orca prints. Open **Solution Explorer** in the right sidebar to select your solution.

You can also check the plugin’s status in the community directory. Once indexed, it appears under **Settings → Plugins** as **C#** by **gabisonia**. The direct install command works while indexing is pending. [Marketplace listing status](https://orca.dev/plugins/gabisonia/orca-csharp)

The first time a solution or language feature needs a helper, the worker uses your SDK to compile the included Roslyn, Solution Explorer, and Hot Reload sources and restore their NuGet dependencies. This needs access to NuGet on a fresh machine. The resulting helpers are reused from your user cache until their sources or the SDK's major version change. Managed debugging also requires NetCoreDbg as described below.

## Choose the .NET SDK

Each .NET major version gets its own language server. The .NET 10 SDK uses csharp-ls 0.28.0 and the .NET 11 SDK uses csharp-ls 0.30.0, as listed in [`server/toolchains.json`](server/toolchains.json). The SDK that a solution or project folder resolves decides which one it uses.

For each solution or project, the worker picks the first `dotnet` that resolves an SDK in that folder. The nearest `global.json` at or above the folder decides, so one workspace can hold a .NET 10 solution and a .NET 11 solution. The worker checks these locations in order:

1. The **.NET CLI path** setting of the C# plugin in Orca's Settings.
2. Each folder on `PATH`.
3. `DOTNET_ROOT`.
4. The install location registered in `/etc/dotnet`.
5. `/usr/local/share/dotnet` and `~/.dotnet`.
6. Homebrew's `dotnet` and `dotnet@N` formulas.
7. `/usr/share/dotnet` and `/usr/lib/dotnet`, or `Program Files\dotnet` on Windows.

Homebrew and Microsoft's installer keep SDKs in separate folders, and a `dotnet` executable only sees the SDKs in its own folder. The worker tries each install until one resolves the SDK, and skips an SDK older than .NET 10 when a later install has a supported one. That way, `brew install dotnet@10` next to `dotnet` works without settings. The **.NET CLI path** setting replaces the search with one `dotnet` for every folder. Solution Explorer shows the SDK version and the `dotnet` path for the selected solution under its header. Commands run from the solution or project folder, and builds, tests, and the debugger run on the same install.

An SDK newer than every entry in `toolchains.json` still works. The plugin runs the newest known language server on the newer runtime and says so in Solution Explorer. Syntax added in that newer C# version can show false errors until the plugin is updated.

## Install from source

You need Orca Desktop 1.4.285 or later with the `orca` CLI, Node.js 20 or later with npm, and the .NET 10 or .NET 11 SDK to build and run the Roslyn host.

```sh
git clone https://github.com/gabisonia/orca-csharp.git
cd orca-csharp
npm ci
npm run build
orca plugin install ./dist/csharp --json
```

Run the approval command printed by Orca to enable the plugin. The worker uses workspace access to find projects and open source files in Orca tabs. Opening C# files and expanding projects can evaluate MSBuild configuration on your machine, so open projects you trust.

## Open a project file

1. Open a local workspace in Orca and select **Solution Explorer** in the right sidebar. A single solution opens automatically. Expand a solution to browse the logical folders and solution items defined in its `.sln` or `.slnx` file. When the workspace contains several solutions, each has its own tree. You can also filter to one solution. Projects outside all those solutions appear at the root. In a workspace without a solution, the projects appear at the root.
2. Expand a project and open a C# file. The tree uses the project's evaluated compile items, including linked files inside the workspace. Use **Refresh** after adding files or editing a project.
3. Select the **C#** view if Orca shows Source. On hosts that provide document identity, the editor connects using the workspace and path supplied by Orca, including for unsaved buffers. On earlier hosts it connects when the tab's contents match exactly one saved C# file. A connected tab remembers its workspace path and resends unsaved edits when the worker restarts. If several files match, or an already-unsaved tab opens without a known path, **Connect this file** lets you confirm it. The editor finds the nearest project that compiles the file and uses its smallest containing solution by C# project count. An applicable solution selected in the explorer takes precedence. Navigation carries that context into the destination tab.

Use **Reveal Active File** to select the connected C# file in its logical project folder. **Collapse All** leaves solution roots open. Project rows show loading progress and offer **Retry** if evaluation fails.

Select a solution or solution folder and use **+** to add an existing workspace project or create one from an installed .NET template. Select a project or source folder to create a C# class, interface, or record there.

Expand a project’s **Dependencies** node to browse its project, package, and framework references. Restored packages show their resolved versions. Choose **More… → NuGet packages…** on a project to search its configured sources, choose a version, or remove an installed package. The .NET SDK applies the change, including central package versions. The tree refreshes when NuGet writes new restore output.

Selecting or expanding a project in Solution Explorer starts loading its Roslyn session in the background. Opening a C# file directly starts the session on demand. Tabs in the same solution share that process, and navigation uses their live buffers, including unsaved edits.

## Quick Open

Click the magnifier in the editor or Solution Explorer. Type a filename or part of its path to search the open folder. Type `#` followed by a type or member name to search the active solution. Results show the declaring type or namespace and the file path. Use a qualified query such as `#Billing.Invoice.Save` to distinguish same-named declarations. Select **Show more results** to continue past the first 100 matches. Use the arrow keys to select a result and Enter to open it.

![Quick Open showing Greet declarations with their declaring types and paths](docs/quick-open.png)

Syntax highlighting, commenting, and editing also work for standalone `.cs` and `.csx` files. If Roslyn underlines types from referenced projects in a fresh checkout, select the project or solution in Solution Explorer and choose **Restore**. The editor checks which sessions depend on the restored assets and rechecks their open buffers, including unsaved edits. Go to Implementation resolves the selected C# symbol in the connected solution, including interface implementations and concrete overrides. Namespace names have no implementations. The plugin pins csharp-ls for each .NET major version in [`server/toolchains.json`](server/toolchains.json).

## Editor shortcuts

In a C# project file, type `.` or `?.` after a receiver to see its available members. Keep typing to narrow the list, then press Enter or click a suggestion to insert it. To reopen the list, click just after the dot or press Ctrl+Space.

| Action | Shortcut |
| --- | --- |
| Complete at cursor | Ctrl+Space |
| Quick Fix at the caret | Cmd/Ctrl+. |
| Rename Symbol | F2 |
| Go to Symbol in File | Cmd/Ctrl+Shift+O |
| Quick Open from the editor | Cmd/Ctrl+P |
| Go to definition | F12 or Cmd/Ctrl+click |
| Peek definition | Alt+F12 |
| Go to implementation | Cmd/Ctrl+F12 |
| Peek references | Shift+F12 |
| Show signature help | Cmd/Ctrl+Shift+Space |
| Format document | Shift+Alt+F |
| Toggle line comment | Cmd/Ctrl+/ |

Right-click a symbol or open the **•••** menu for editor actions. A single definition or implementation opens at its exact source range. F12 on a framework or package symbol opens a read-only source or metadata declaration at the resolved type or overload. Press Escape to return to the caller. Multiple implementations open inline, grouped by source file with their declaring type and line number. Up and Down preview the selected result. Click or press Enter to jump, or Escape to return to the editor. Peek Definition opens the preview even for a single result.

## Editing and refactoring

Type a member prefix to filter dot suggestions. Roslyn provides ranking, filter text, and preselection. Complete member lists are reused while you type. A connected file gains semantic colors for namespaces, types, methods, properties, fields, and parameters. In the editor’s **•••** menu, **Show parameter names** and **Show inferred types** independently enable inline hints. Hints appear only in the editor. Enable **Show reference counts** to see how many workspace references each visible declaration has. Click a count to inspect its callers. The outline includes nested types and overloaded signatures from the unsaved buffer.

Use **Quick Fix** on an unresolved type to choose a namespace or on an unused import to remove it. Quick Fix also offers Roslyn actions for the caret or selected members, including implementing an interface, generating a constructor, and adding an applicable await. Undo applies to the whole fix. **Rename Symbol** previews affected files and line numbers. Applying it edits connected buffers and saves changes to affected closed files. A read-only file or a change since preview requires a fresh preview.

## Problems, build, and test

- **Problems** groups diagnostics for open C# buffers by file and severity. Select one to open its source range.
- In **Solution Explorer**, select a project or solution row and choose **Restore** or **Build**. Under **More…**, choose **Clean** or **Rebuild** for either target, or **Watch** to rebuild a project when its saved files change. The output shows the target and command status. Build reads saved files. Click a compiler diagnostic to open its location, or choose **Cancel** while a command is running.
- Choose **More… → Set startup project…** on an executable project, select a launch profile, and run it. The Run button in the Explorer toolbar reuses the saved selection for that workspace. **Stop** ends the process.
- In **Test Explorer**, select a test project and choose **Discover tests**. xUnit, NUnit and MSTest projects work on VSTest and on Microsoft.Testing.Platform. TUnit projects run only on Microsoft.Testing.Platform. Test Explorer runs a project with `IsTestingPlatformApplication` (xUnit v3, MSTest.Sdk, the NUnit runner, TUnit) through Microsoft.Testing.Platform's server mode. It runs other projects with `dotnet test` on VSTest. A multi-targeted Microsoft.Testing.Platform project runs on every target framework. Each result shows its framework, and clicking a result runs only that framework's build. A framework that cannot start fails the run. Choose **Discover workspace** to group tests by project and class. Repeat discovery after adding or renaming tests. Click a test to run it, choose **Debug** to stop on its breakpoints, or use **Run project tests**. The C# gutter also has Run actions beside test classes and Run/Debug beside test methods. The panel displays pass, fail, and skip outcomes, failure messages, and cancellation status. Running tests executes the selected project’s test code on your machine.

Choose **Run with coverage** in Test Explorer for a test project that collects coverage. A VSTest project needs `coverlet.collector`. A Microsoft.Testing.Platform project needs `Microsoft.Testing.Extensions.CodeCoverage` (included in MSTest.Sdk, the MSTest package and TUnit) or `coverlet.MTP`. These collectors skip the test assembly itself, so the report covers the projects under test. The report lists covered and executable lines by project and source file. Open a file to see ✓ and × in its gutter. **Hide line coverage** in the editor menu toggles the marks. A new coverage run replaces the previous report.

## Managed debugging

Install [NetCoreDbg](https://github.com/Samsung/netcoredbg/releases) for your operating system and architecture. Put its executable on the Orca worker’s PATH, set `ORCA_NETCOREDBG` to its absolute path, or extract its directory to `~/.local/share/orca-csharp/netcoredbg`.

In a connected C# file, click the breakpoint gutter or press F9 on an executable line. F5 builds and launches the startup project in Debug. When Orca stops, select a stack frame to inspect its locals. F10 steps over, F11 steps into, Shift+F11 steps out, and F5 continues. A hollow breakpoint shows its binding status on hover. Use **Stop** or **Restart** in the debugger controls.

### Hot Reload on Apple Silicon

With the .NET 10 SDK, CMake, Xcode Command Line Tools, and the official NetCoreDbg 3.2.0-1092 macOS ARM64 release installed, run the following from the repository root. You can pass the directory containing the stock debugger as the script’s first argument.

```sh
./scripts/netcoredbg/install-macos.sh
```

The script builds a separate NetCoreDbg executable with its upstream Hot Reload hook and an Orca debug protocol extension. Orca picks it up on the next F5 session. An explicit `ORCA_NETCOREDBG` setting takes precedence.

Start a .NET 10 project with F5, edit and save a method in the startup project, then click **Apply changes** while the app is running. The next call uses the updated method. The initial implementation supports synchronous method bodies that keep subsequent source lines in place. Changes to declarations, async methods, lambdas, generated code, and referenced projects require **Restart**. If the debugger reports a partial update, the status identifies the failed stage when available and asks for a restart.

## Development

After installing the dependencies, run the following from the repository root.

```sh
npx playwright-core install chromium
npm run build
npm test
orca plugin validate ./dist/csharp --json
orca plugin check ./dist/csharp --json
```

The root manifest, `worker.mjs`, `editor/bundle.js`, and the four generated `index.html` files are the installable directory package. Edit the `template.html` files and the sources, run `npm run build`, and commit the refreshed outputs. Before tagging a release, run `orca plugin check .` and `orca plugin release-entry .` from a clean checkout. To exercise that checkout in the browser, run `CSHARP_TEST_PACKAGE=/path/to/checkout node --test tests/explorer.test.mjs` from your development tree.

For each new directory release, bump the version, commit the verified package, and push a matching `vX.Y.Z` tag. The `orca-plugin` GitHub topic lets Orca discover the tag. Each listed version is pinned to its commit and content hash. [Orca publishing guide](https://orca.dev/plugins/add)

To run the Hot Reload integration test, set `ORCA_NETCOREDBG` to the executable built by the setup script and run `ORCA_TEST_HOT_RELOAD=1 node --test tests/debugging.test.mjs` after building the plugin.

The tests exercise the packaged editor and worker against a two-project .NET fixture. The fixtures target the major version of the SDK under test. To test another SDK, put its folder first on `PATH` for both the build and the tests, for example `PATH=~/.dotnet10:$PATH npm run build` and then `PATH=~/.dotnet10:$PATH npm test`. To capture both palettes at normal and narrow widths, run `CSHARP_CAPTURE=1 npm test` in a POSIX shell. Screenshots are saved in `.orca/shots/`.

### Dot completion latency

The benchmark times a dot keystroke in `App/Caller.cs` until the first animation frame with a visible `Greet` suggestion. On the same machine and two-project fixture, five alternating runs per version produced five first-use samples and 25 warm samples per version. First use includes starting Roslyn.

| Package | First-use median | First-use p95 | Warm median | Warm p95 |
| --- | ---: | ---: | ---: | ---: |
| 0.3.6 | 2,471 ms | 2,476 ms | 85 ms | 121 ms |
| 0.13.0 | 2,425 ms | 2,458 ms | 46 ms | 73 ms |

To measure a built package, run `CSHARP_BENCH_PACKAGE=dist/csharp node --test tests/explorer.test.mjs`. Each run prints one first-use measurement and five warm measurements.

A separate benchmark used a 99-project folder on one machine. Each version had three fresh sessions per opening method and four repeated dots per session. The table shows median keystroke-to-visible-member times.

| How the file was opened | 0.13.2 | 0.13.3 |
| --- | ---: | ---: |
| Directly, with a cold Roslyn session | 5.51 s | 5.68 s |
| From Explorer, eight seconds after selecting the project | 5.88 s | 394 ms |
| Repeated dots across both opening methods | 78 ms | 75 ms |

## License

The plugin uses the [MIT License](LICENSE). The build includes license notices for bundled dependencies in `THIRD-PARTY-NOTICES.txt`.
