namespace Demo;

public class Checks
{
    [TUnit.Core.Test] public async System.Threading.Tasks.Task Works() => await TUnit.Assertions.Assert.That(Calculator.Add(1, 1)).IsEqualTo(2);
    [TUnit.Core.Test] public void Fails() => throw new System.Exception("expected-test-message");
    [TUnit.Core.Test, TUnit.Core.Skip("fixture")] public void Later() {}
}

public class Outer
{
    public class Inner
    {
        [TUnit.Core.Test] public async System.Threading.Tasks.Task Nested() => await TUnit.Assertions.Assert.That(Calculator.Add(1, 2)).IsEqualTo(3);
    }
}
