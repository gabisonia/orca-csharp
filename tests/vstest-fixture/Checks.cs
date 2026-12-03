namespace Demo;

public class Checks
{
    [Xunit.Fact] public void Works() {}
    [Xunit.Fact] public void Fails() => Xunit.Assert.True(false, "expected-test-message");
    [Xunit.Fact(Skip = "fixture")] public void Later() {}
}
