namespace Demo;

public class Checks
{
    [Xunit.Fact] public void Works() => Xunit.Assert.Equal(2, Calculator.Add(1, 1));
    [Xunit.Fact] public void Fails() => Xunit.Assert.Fail("expected-test-message");
    [Xunit.Fact(Skip = "fixture")] public void Later() {}
}

public class Outer
{
    public class Inner
    {
        [Xunit.Fact] public void Nested() => Xunit.Assert.Equal(3, Calculator.Add(1, 2));
    }
}
