import puppeteer from 'puppeteer'

const browser = await puppeteer.launch({ headless: false })
const page = await browser.newPage()

const categoryPages = [
    { url: 'https://www.partselect.com/Refrigerator-Parts.htm', category: 'Refrigerator' },
    { url: 'https://www.partselect.com/Dishwasher-Parts.htm', category: 'Dishwasher' }
]

const allUrls = []

for (const { url, category } of categoryPages) {
    await page.goto(url)
    const urls = await page.evaluate(() => {
        const links = []
        document.querySelectorAll('a.nf__part__detail__title').forEach(a => {
            const href = a.getAttribute('href')?.split('?')[0]
            if (href) links.push('https://www.partselect.com' + href)
        })
        return links
    })
    allUrls.push(...urls.map(url => ({ url, category })))
}


console.log(allUrls)

await browser.close()