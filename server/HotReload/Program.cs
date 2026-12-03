using System.Runtime.Loader;
using System.Text.Json;

var sessionDir = args[0];
try
{
    var compiler = args[2];
    AssemblyLoadContext.Default.Resolving += (context, name) =>
        name.Name is "Microsoft.CodeAnalysis" or "Microsoft.CodeAnalysis.CSharp"
            ? context.LoadFromAssemblyPath(Path.Combine(compiler, name.Name + ".dll")) : null;
    RunSession(sessionDir, args[1]);
}
catch (Exception error)
{
    Reply("error", error.Message);
}

static void Reply(string status, string message) =>
    Console.WriteLine(JsonSerializer.Serialize(new { status, message }));

static void RunSession(string directory, string program)
{
    using var session = new EditSession(directory, program);
    Reply("ready", "");
    while (Console.ReadLine() is { } line)
    {
        try
        {
            using var request = JsonDocument.Parse(line);
            var file = request.RootElement.GetProperty("file").GetString()!;
            var editorText = request.RootElement.TryGetProperty("editorText", out var buffer) ? buffer.GetString() : null;
            var generation = session.Prepare(file, editorText);
            if (generation == null)
            {
                Reply("unchanged", "This file matches the running version.");
                continue;
            }
            Console.WriteLine(JsonSerializer.Serialize(new { status = "prepared", generation }));
            // Advancing the baseline needs a successful reply from the debugger.
            if (Console.ReadLine() != "commit") return;
            session.Commit();
            Reply("committed", "Applied the saved method changes.");
        }
        catch (Exception error)
        {
            Reply("error", error.Message);
        }
    }
}
