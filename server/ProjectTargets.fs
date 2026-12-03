module Orca.CSharp.ProjectTargets

open System
open System.Collections.Generic
open System.IO
open System.Text.Json
open Microsoft.Build.Construction
open Microsoft.Build.Evaluation

type Request = {
    file: string
    projects: string array
    solutions: string array
    preferred: string
}

let private pathComparer =
    if OperatingSystem.IsWindows() then StringComparer.OrdinalIgnoreCase else StringComparer.Ordinal

// Compile items may refer to a workspace file through a file or directory symlink.
let private matchesSource file =
    let root = Directory.GetCurrentDirectory()
    let directories = Dictionary<string, string>(pathComparer)
    directories[root] <- root
    let rec resolveDirectory (path: string) =
        match directories.TryGetValue path with
        | true, resolved -> resolved
        | _ ->
            let parent = resolveDirectory (Path.GetDirectoryName path)
            let info = DirectoryInfo(Path.Combine(parent, Path.GetFileName path))
            let target = info.ResolveLinkTarget(true)
            let resolved = if isNull target then info.FullName else target.FullName
            directories[path] <- resolved
            resolved
    let prefix = if Path.EndsInDirectorySeparator root then root else root + string Path.DirectorySeparatorChar
    let comparison = if OperatingSystem.IsWindows() then StringComparison.OrdinalIgnoreCase else StringComparison.Ordinal
    fun (source: string) ->
        if pathComparer.Equals(source, file) then true
        elif not (source.StartsWith(prefix, comparison) && source.EndsWith(".cs", StringComparison.OrdinalIgnoreCase)) then false
        else
            try
                let directory = resolveDirectory (Path.GetDirectoryName source)
                let info = FileInfo(Path.Combine(directory, Path.GetFileName source))
                let target = info.ResolveLinkTarget(true)
                pathComparer.Equals((if isNull target then info.FullName else target.FullName), file)
            with
            | :? IOException | :? UnauthorizedAccessException -> false

let private owner (collection: ProjectCollection) matches (project: string) =
    let fullProject = Path.GetFullPath project
    let initial = collection.LoadProject fullProject
    let frameworks = initial.GetPropertyValue("TargetFrameworks").Split(';', StringSplitOptions.RemoveEmptyEntries)
    let evaluations = seq {
        if Array.isEmpty frameworks then yield initial
        else
            for framework in frameworks do
                let properties = Dictionary<string, string>()
                properties.Add("TargetFramework", framework)
                yield collection.LoadProject(fullProject, properties, null)
    }
    evaluations |> Seq.tryPick (fun evaluation ->
        evaluation.GetItems("Compile") |> Seq.tryPick (fun item ->
            let source = item.GetMetadataValue("FullPath")
            if not (matches source) then None
            else
                let link = item.GetMetadataValue("Link")
                let logical =
                    if String.IsNullOrEmpty link then Path.GetRelativePath(Path.GetDirectoryName(fullProject), source)
                    else link
                let display = logical.Replace('\\', '/')
                Some (if display.Split('/') |> Array.contains ".." then Path.GetFileName source else display)))

let run () =
    let request = JsonSerializer.Deserialize<Request>(Console.In.ReadToEnd())
    let matches = matchesSource (Path.GetFullPath request.file)
    let membership = Dictionary<string, ResizeArray<string>>(pathComparer)
    let sizes = Dictionary<string, int>()
    for solution in request.solutions do
        let parsed = SolutionFile.Parse(Path.GetFullPath solution)
        let projects =
            parsed.ProjectsInOrder
            |> Seq.filter (fun entry -> entry.RelativePath.EndsWith(".csproj", StringComparison.OrdinalIgnoreCase))
            |> Seq.toArray
        sizes[solution] <- projects.Length
        for entry in projects do
            let project = entry.AbsolutePath
            if not (membership.ContainsKey project) then membership.Add(project, ResizeArray())
            membership[project].Add solution

    let targetFor project =
        match membership.TryGetValue(Path.GetFullPath project) with
        | true, solutions ->
            solutions |> Seq.minBy (fun solution -> solution <> request.preferred, sizes[solution], solution)
        | _ -> project

    // The caller orders candidate projects by proximity to the file. An explicit
    // Explorer or navigation context takes precedence, including for linked files.
    let candidates = request.projects |> Array.map (fun project -> project, targetFor project)
    let preferred, others = candidates |> Array.partition (fun (_, target) -> target = request.preferred)
    use collection = new ProjectCollection()
    let selected =
        Seq.append preferred others
        |> Seq.tryPick (fun (project, target) ->
            owner collection matches project
            |> Option.map (fun display -> {| target = target; project = project; display = display |}))
    Console.Write(JsonSerializer.Serialize selected)

// ProjectGraph follows evaluated ProjectReferences, including references outside
// a solution and inner builds of multi-targeted projects.
let restoreInputs () =
    let target = JsonSerializer.Deserialize<string>(Console.In.ReadToEnd()) |> Path.GetFullPath
    let entries =
        if target.EndsWith(".csproj", StringComparison.OrdinalIgnoreCase) then [| target |]
        else
            (SolutionFile.Parse target).ProjectsInOrder
            |> Seq.filter (fun entry -> entry.RelativePath.EndsWith(".csproj", StringComparison.OrdinalIgnoreCase))
            |> Seq.map (fun entry -> entry.AbsolutePath)
            |> Seq.toArray
    let assets = HashSet<string>(pathComparer)
    if entries.Length > 0 then
        let graph = Microsoft.Build.Graph.ProjectGraph(entries)
        for node in graph.ProjectNodes do
            let project = node.ProjectInstance
            let file = project.GetPropertyValue("ProjectAssetsFile")
            if not (String.IsNullOrWhiteSpace file) then
                assets.Add(Path.GetFullPath(file, project.Directory)) |> ignore
    Console.Write(JsonSerializer.Serialize(Seq.toArray assets))
