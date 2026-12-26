# pinyin cli

This is a command line tool for transform chinese to pinyin.

## INSTALL

```shell
npm install pinyin-cli -g
```

## USAGE

```shell
pinyin 中文
```

When you omit the text argument, you can pipe text to the command or redirect a
UTF-8 file. The command converts each line and preserves its line ending.

```shell
printf '%s\n' '中文' | pinyin
pinyin -s NORMAL < input.txt > output.txt
```

Run `pinyin --help` for more options.
