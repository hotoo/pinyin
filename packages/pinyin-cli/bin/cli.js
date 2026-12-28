const { pipeline } = require("stream");
const commander = require('commander');
const pinyin = require('pinyin').default;

function convertInput(convert) {
  process.stdin.setEncoding("utf8");
  pipeline(process.stdin, async function* (source) {
    let pending = "";
    for await (const chunk of source) {
      pending += chunk;
      const end = Math.max(pending.lastIndexOf("\r"), pending.lastIndexOf("\n")) + 1;
      if (end > 0) {
        yield pending.slice(0, end).replace(/[^\r\n]+/g, convert);
        pending = pending.slice(end);
      }
    }
    if (pending) {
      yield convert(pending);
    }
  }, process.stdout, (error) => {
    if (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  });
}

function run(argv = process.argv, output = console.log) {
  const program = new commander.Command();

  program
    .version(require('../package').version)
    .usage('[options] 汉字')
    .option('-v, --version', 'output the version number')
    .option('-s, --style <style>', 'pinyin styles: [NORMAL,TONE,TONE2,INITIALS,FIRST_LETTER]')
    .option('-m, --mode <mode>', 'pinyin mode: [NORMAL,SURNAME]')
    .option('-S, --segment [segment]', 'segmentation word to phrases, support "Intl.Segmenter", "nodejieba", "@node-rs/jieba", "segmentit"')
    .option('-h, --heteronym', 'output heteronym pinyins')
    .option('-g, --group', 'output group by phrases')
    .option('-c, --compact', 'output the compact pinyin result')
    .option('-p, --separator <separator>', 'separator between words')
    .parse(argv);

  if (program.list) {
    process.exit();
  }

  const validSegmentList = ["Intl.Segmenter", "nodejieba", "@node-rs/jieba", "segmentit", true, false, undefined];
  if (!validSegmentList.includes(program.segment)) {
    program.args.splice(0, 0, program.segment);
    program.segment = true;
  }

  if (program.args.length === 0 && process.stdin.isTTY) {
    program.help();
  }

  const options = {
    style: program.style || "TONE",
    mode: program.mode || "NORMAL",
    heteronym: program.heteronym || false,
    group: program.group || false,
    segment: program.segment || false,
    compact: program.compact || false,
  };

  const separator = program.separator === undefined ? ' ' : program.separator;
  const convert = (text) => pinyin(text, options).join(separator);
  if (program.args.length === 0) {
    convertInput(convert);
    return;
  }

  const result = convert(program.args.join(" "));
  output(result);
  return result;
}

module.exports = { run };
