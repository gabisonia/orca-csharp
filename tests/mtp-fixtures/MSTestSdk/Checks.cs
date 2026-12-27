using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Demo;

[TestClass]
public class Checks
{
    [TestMethod] public void Works() => Assert.AreEqual(2, Calculator.Add(1, 1));
    [TestMethod] public void Fails() => Assert.Fail("expected-test-message");
    [TestMethod, Ignore("fixture")] public void Later() {}
}

[TestClass]
public class Outer
{
    [TestClass]
    public class Inner
    {
        [TestMethod] public void Nested() => Assert.AreEqual(3, Calculator.Add(1, 2));
    }
}
