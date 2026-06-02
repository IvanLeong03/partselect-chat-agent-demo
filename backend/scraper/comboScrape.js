import puppeteer from 'puppeteer'
import { writeFileSync } from 'fs'
import allUrls from './data/productList.js'


const delay = ms => new Promise(resolve => setTimeout(resolve, ms))


const parts = []
for (const { url, category } of allUrls) {
    const browser = await puppeteer.launch({ headless: false })
    const page = await browser.newPage()

    console.log(`Scraping ${url}`)
    await page.goto(url)
    await delay(2000 + Math.random() * 2000)

    //await page.screenshot({ path: `./scraper/data/debug-${Date.now()}.png` })

    const part = await page.evaluate(() => {
        const spans = document.querySelectorAll('.text-sm .text-teal')
        return {
        name: document.querySelector('h1.title-lg')?.innerText?.trim(),
        partSelectNumber: spans[0]?.innerText?.trim(),
        manufacturerPartNumber: spans[1]?.innerText?.trim(),
        price: document.querySelector('.price')?.innerText?.trim().replace(/[\$\n\s]/g, ''),
        inStock: document.querySelector('.js-partAvailability')?.innerText?.trim(),
        description: document.querySelector('[itemprop="description"]')?.innerText?.trim(),
        url: window.location.href
        }
    })

    const troubleshooting = await page.evaluate(() => {
        const container = document.querySelector('.pd__wrap.row')
        const sections = container?.querySelectorAll('.col-md-6.mt-3')
        let symptoms = []
        let worksWithProducts = []

        sections?.forEach(section => {
        const header = section.querySelector('.bold.mb-1')?.innerText?.trim()
        const items = []
        section.querySelectorAll('li').forEach(li => {
            const text = li.innerText?.trim()
            if (text) items.push(text)
        })
        if (header?.includes('symptoms')) symptoms = items
        if (header?.includes('following products')) worksWithProducts = items
        })

        const replacesRaw = container?.querySelector('[data-collapse-container]')?.innerText?.trim()
        const replacesModels = replacesRaw
        ? replacesRaw.split(',').map(m => m.trim()).filter(Boolean)
        : []

        return { symptoms, worksWithProducts, replacesModels }
    })

    const compatibleModels = await page.evaluate(() => {
        const rows = document.querySelectorAll('.pd__crossref__list .row')
        const models = []
        rows.forEach(row => {
        const brand = row.querySelector('.col-6.col-md-3')?.innerText?.trim()
        const model = row.querySelector('a.col-6')?.innerText?.trim()
        const type = row.querySelector('.col.col-md-6')?.innerText?.trim()
        if (model) models.push({ brand, model, type })
        })
        return models
    })

    parts.push({ ...part, category, ...troubleshooting, compatibleModels })

    await browser.close()
}

// save to JSON
writeFileSync('./scraper/data/parts.json', JSON.stringify(parts, null, 2))
console.log(`Done. Saved ${parts.length} parts to scraper/data/parts.json`)

