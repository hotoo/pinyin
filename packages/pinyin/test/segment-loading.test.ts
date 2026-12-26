describe("Rust segmenter initialization", () => {
  afterEach(() => {
    jest.dontMock("@node-rs/jieba");
    jest.resetModules();
  });

  it("retries loading after a failed initialization", () => {
    let initialized = false;
    const load = jest.fn()
      .mockImplementationOnce(() => { throw new Error("dictionary unavailable"); })
      .mockImplementation(() => { initialized = true; });
    const cut = jest.fn(() => {
      if (!initialized) throw new Error("dictionary unavailable");
      return ["中文", "测试"];
    });
    jest.doMock("@node-rs/jieba", () => ({ load, cut }), { virtual: true });

    jest.isolateModules(() => {
      const { segment } = jest.requireActual("../src/segment");
      expect(segment("中文测试", "@node-rs/jieba")).toEqual(["中文测试"]);
      expect(segment("中文测试", "@node-rs/jieba")).toEqual(["中文", "测试"]);
      expect(segment("中文测试", "@node-rs/jieba")).toEqual(["中文", "测试"]);
    });

    expect(load).toHaveBeenCalledTimes(2);
    expect(cut).toHaveBeenCalledTimes(2);
  });

  it("loads only once after successful initialization", () => {
    const load = jest.fn();
    const cut = jest.fn(() => ["中文"]);
    jest.doMock("@node-rs/jieba", () => ({ load, cut }), { virtual: true });

    jest.isolateModules(() => {
      const { segment } = jest.requireActual("../src/segment");
      segment("中文", "@node-rs/jieba");
      segment("中文", "@node-rs/jieba");
    });

    expect(load).toHaveBeenCalledTimes(1);
    expect(cut).toHaveBeenCalledTimes(2);
  });
});
