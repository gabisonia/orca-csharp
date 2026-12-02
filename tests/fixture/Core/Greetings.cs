namespace Demo;

public class Hello : IGreeting
{
    public string Greet(string name) => $"Hello {name}";
}

public class Welcome : IGreeting
{
    public string Greet(string name) => $"Welcome {name}";
}
