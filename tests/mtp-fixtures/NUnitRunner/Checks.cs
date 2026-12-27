namespace Demo;

public class Checks
{
    [NUnit.Framework.Test] public void Works() => NUnit.Framework.Assert.That(Calculator.Add(1, 1), NUnit.Framework.Is.EqualTo(2));
    [NUnit.Framework.Test] public void Fails() => NUnit.Framework.Assert.Fail("expected-test-message");
    [NUnit.Framework.Test, NUnit.Framework.Ignore("fixture")] public void Later() {}
}

public class Outer
{
    public class Inner
    {
        [NUnit.Framework.Test] public void Nested() => NUnit.Framework.Assert.That(Calculator.Add(1, 2), NUnit.Framework.Is.EqualTo(3));
    }
}
