import puppeteer from 'puppeteer'

const browser = await puppeteer.launch({ headless: false }) // headless: false so you can see what's happening
const page = await browser.newPage()

await page.goto('https://www.partselect.com/PS11752778-Whirlpool-WPW10321304-Refrigerator-Door-Shelf-Bin.htm')
//await page.goto('https://www.partselect.com/PS817681-Frigidaire-240495804-Freezer-Door-Bin.htm')
//await page.goto('https://www.partselect.com/PS11765620-Whirlpool-W10884390-Refrigerator-Ice-Maker-Assembly.htm')

//try with a dishwasher part now:
//await page.goto('https://www.partselect.com/PS12585623-Frigidaire-5304517203-Lower-Spray-Arm.htm')


const part = await page.evaluate(() => {
    const spans = document.querySelectorAll('.text-sm .text-teal')
    const partSelectNumber = spans[0]?.innerText?.trim()
    const manufacturerPartNumber = spans[1]?.innerText?.trim()
    const breadcrumbs = document.querySelector('ol.breadcrumbs')?.innerText?.trim().split('\n')
    const category = breadcrumbs?.[1]?.trim()
    
    return {
        name: document.querySelector('h1.title-lg')?.innerText?.trim(),
        partSelectNumber,
        manufacturerPartNumber,
        category,
        price: document.querySelector('.price')?.innerText?.trim().replace(/[\$\n\s]/g, ''),
        inStock: document.querySelector('.js-partAvailability')?.innerText?.trim(),
        description: document.querySelector('[itemprop="description"]')?.innerText?.trim()
    }
})

console.log(part)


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

    // note: this is the first element with a CSS data-collapse-container attribute
    const replacesRaw = container?.querySelector('[data-collapse-container]')?.innerText?.trim()
    const replacesModels = replacesRaw
        ? replacesRaw.split(',').map(m => m.trim()).filter(Boolean)
        : []

    return { symptoms, worksWithProducts, replacesModels }
})

console.log(troubleshooting)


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

console.log(compatibleModels.slice(0, 3))


await browser.close()