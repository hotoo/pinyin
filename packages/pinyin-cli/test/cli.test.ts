import { exec, execFile } from "child_process";
import * as cli from "../bin/cli";

const testcases = [
  {
    command: "pinyin 中国",
    stdout: "zhōng guó",
  },
  {
    command: "pinyin -h 中国",
    stdout: "zhōng,zhòng guó",
  },
  {
    command: "pinyin -hS 中国",
    stdout: "zhōng guó",
  },
  {
    command: "pinyin -S 中国",
    stdout: "zhōng guó",
  },
  {
    command: "pinyin 重心",
    stdout: "zhòng xīn",
  },
  {
    command: "pinyin 重复",
    stdout: "zhòng fù",
  },
  {
    command: "pinyin -h 重复",
    stdout: "zhòng,chóng fù",
  },
  {
    command: "pinyin -hS 重复",
    stdout: "chóng fù",
  },
  {
    command: "pinyin -hS -s NORMAL 重复",
    stdout: "chong fu",
  },
  {
    command: "pinyin -s INITIALS 重复",
    stdout: "zh f",
  },
  {
    command: "pinyin -p _ 重心",
    stdout: "zhòng_xīn",
  },
  {
    command: "pinyin -p '*' -s INITIALS 重复",
    stdout: "zh*f",
  },
  {
    command: "pinyin -p '' -s normal 重复",
    stdout: "zhongfu",
  },
  {
    command: "pinyin -Sg 我喜欢你",
    stdout: "wǒ xǐhuān nǐ",
  },

];

describe("cli: command line interface.", function() {

  testcases.forEach(function(testcase) {
    it("covers $ " + testcase.command, function() {
      const args = (testcase.command.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [])
        .slice(1)
        .map(function(arg) {
          return arg.replace(/^(['"])(.*)\1$/, "$2");
        });
      const argv = ["node", "bin/pinyin"].concat(args);
      expect(cli.run(argv, function(result) { void result; })).toEqual(testcase.stdout);
    });
  });

  testcases.forEach(function(testcase) {

    it("$ " + testcase.command, function(done) {
      exec("bin/" + testcase.command, function(err, stdout) {
        expect(err).toEqual(null);
        expect(stdout).toEqual(testcase.stdout + "\n");
        done();
      });
    });

  });


  it("reads UTF-8 input and preserves line endings and blank lines", function(done) {
    const child = execFile(process.execPath, ["bin/pinyin", "-s", "NORMAL", "-p", "_"], (err, stdout) => {
      expect(err).toEqual(null);
      expect(stdout).toEqual("zhong_guo\r\n\r\nzhong_wen");
      done();
    });
    child.stdin.end("中国\r\n\r\n中文", "utf8");
  });

  it("emits a complete line before stdin ends", function(done) {
    const child = execFile(process.execPath, ["bin/pinyin"], { timeout: 4000 }, (err, stdout) => {
      expect(err).toEqual(null);
      expect(stdout).toEqual("zhōng guó\nzhōng wén");
      done();
    });
    child.stdout.once("data", () => child.stdin.end("中文", "utf8"));
    child.stdin.write("中国\n", "utf8");
  });

  it("uses positional text when standard input is also supplied", function(done) {
    const child = execFile(process.execPath, ["bin/pinyin", "中国"], (err, stdout) => {
      expect(err).toEqual(null);
      expect(stdout).toEqual("zhōng guó\n");
      done();
    });
    child.stdin.end("中文", "utf8");
  });

});
