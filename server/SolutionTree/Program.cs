using System.Text.Json;
using Microsoft.VisualStudio.SolutionPersistence.Serializer;

var root = Directory.GetCurrentDirectory();
var solutions = JsonSerializer.Deserialize<string[]>(Console.In.ReadToEnd())!;
var layouts = new List<object>();
foreach (var solution in solutions)
{
    var file = Path.GetFullPath(solution, root);
    var directory = Path.GetDirectoryName(file)!;
    string Relative(string entry) =>
        Path.GetRelativePath(root, Path.GetFullPath(entry.Replace('\\', '/'), directory));
    try
    {
        var serializer = SolutionSerializers.GetSerializerByMoniker(file)!;
        var model = await serializer.OpenAsync(file, CancellationToken.None);
        var folders = model.SolutionFolders.Select(folder => new {
            path = folder.Path,
            items = folder.Files?.Select(Relative).ToArray() ?? []
        }).ToArray();
        var projects = model.SolutionProjects
            .Where(project => project.FilePath.EndsWith(".csproj", StringComparison.OrdinalIgnoreCase))
            .Select(project => new { path = Relative(project.FilePath), folder = project.Parent?.Path })
            .ToArray();
        layouts.Add(new { solution, folders, projects });
    }
    catch (Exception error)
    {
        // Keep the other solutions browsable if one file is incomplete or unreadable.
        layouts.Add(new { solution, error = error.Message });
    }
}
Console.Write(JsonSerializer.Serialize(layouts));
