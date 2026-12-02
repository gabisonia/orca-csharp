using Demo;

public class Caller
{
    public string Run(IGreeting service) => service.Greet("Orca");
}
