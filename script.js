import fs from "node:fs/promises";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import chalk from "chalk";
import { JSDOM } from "jsdom";

async function fetchTotalPageNumbers(pageUrl) {
    let newPageurl;

    const url = new URL(pageUrl);
    let isRunning = true;
    let count = 0;

    let output = [];

    while (isRunning) {
        count = 0;

        const response = await fetch(pageUrl);
        const html = await response.text();
        const dom = new JSDOM(html);
        const pageNumbers = dom.window.document.querySelectorAll(".paginate a span");

        const nextLink = dom.window.document.querySelectorAll(".paginate a em");

        for (const element of pageNumbers) {
            output.push(element.textContent);
        }

        for (const element of nextLink) {
            if (element.textContent === "Next Page") {
                newPageurl = `${url.hostname}${element.parentElement.href}`;

                pageUrl = `https://${newPageurl}`;

                count++;
            }
        }

        if (!(count > 0 && count < 2)) {
            isRunning = false;
        }
    }
    return output;
}

async function fetchUrlFromWebtoons(pageUrl, totalPage) {
    let urlList = [];

    const url = new URL(pageUrl);
    let websiteUrl;
    let counter = 1;

    while (totalPage > 0) {
        websiteUrl = `${url.href}&page=${counter}`;

        console.log("Fetching URL:", websiteUrl);

        const response = await fetch(websiteUrl);
        const html = await response.text();
        const dom = new JSDOM(html);
        const aElement = dom.window.document.querySelectorAll("a");

        for (const element of aElement) {
            const href = element.href;

            if (
                href.includes(url.pathname.replace("/list", "")) &&
                href.startsWith(`https://${url.host}`) &&
                href.includes("episode_no=") &&
                href.includes("title_no=")
            ) {
                if (element.textContent.trim() !== "First episode") {
                    urlList.push({
                        title: element.textContent.trim(),
                        href,
                    });
                }
            }
        }

        totalPage--;
        counter++;
    }

    return urlList;
}

async function main() {
    const rl = readline.createInterface({ input, output });

    console.log(chalk.yellow.bold("\nWelcome to the Webtoon URL Fetcher!\n"));

    console.log(
        chalk.gray(
            "\nThis tool will help you fetch all the episode URLs from a webtoon (manga/manhwa) series.\n",
        ),
    );

    console.log(
        chalk.gray(
            "\nPlease make sure to enter a valid URL from the supported webtoon platforms.\n",
        ),
    );

    console.log(chalk.red("\nNote: Type exit at any prompt to quit the application.\n"));

    const url = await rl.question(
        chalk.green("\nEnter the URL of the webtoon (manga / manhwa):  "),
    );

    const fileName = await rl.question(
        chalk.cyan("\nEnter the name of the output file (without extension):  "),
    );

    rl.close();

    const totalPage = await fetchTotalPageNumbers(url);

    const urlList = await fetchUrlFromWebtoons(url, totalPage.length);

    console.log(`Writing URL list to ${fileName}.json...`);

    await fs.writeFile(`${fileName}.json`, JSON.stringify(urlList));
}

main();
