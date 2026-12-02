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
    for solution in request.solutions do
        let parsed = SolutionFile.Parse(Path.GetFullPath solution)
        for entry in parsed.ProjectsInOrder |> Seq.filter (fun p -> p.RelativePath.EndsWith(".csproj", StringComparison.OrdinalIgnoreCase)) do
            let project = entry.AbsolutePath
            if not (membership.ContainsKey project) then membership.Add(project, ResizeArray())
            membership[project].Add solution

    use collection = new ProjectCollection()
    let results = Dictionary<string, {| project: string; display: string |}>()
    for project in request.projects do
        let targets =
            match membership.TryGetValue(Path.GetFullPath project) with
            | true, solutions -> solutions.ToArray()
            | _ -> [| project |]
        if targets |> Array.exists (results.ContainsKey >> not) &&
           (isNull request.preferred || not (results.ContainsKey request.preferred)) then
            match owner collection matches project with
            | Some display ->
                for target in targets do results.TryAdd(target, {| project = project; display = display |}) |> ignore
            | None -> ()
    Console.Write(JsonSerializer.Serialize results)
