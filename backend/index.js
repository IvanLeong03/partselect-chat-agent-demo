import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import Anthropic from '@anthropic-ai/sdk'
import { readFileSync } from 'fs'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// Load parts data into memory
const parts = JSON.parse(readFileSync('./scraper/data/parts.json', 'utf-8'))
    .map(p => ({
        ...p,
        replacesModels: p.replacesModels.filter(m => !m.includes('Show more'))
    }))

console.log(`Loaded parts: ${parts.length} in total`)

//functions to call
const tools = [
    {
        name: 'get_part_by_id',
        description: 'Look up specific part by PartSelect number or manufacturer part number',
        input_schema: {
            type: 'object',
            properties: {
                part_number: {
                    type: 'string',
                    description: 'The part number to look up, e.g. PS11752778'
                }
            },
            required: ['part_number']
        }
    },
    {
        name: 'check_compatibility',
        description: 'Check if part is compatible with specific appliance model number',
        input_schema: {
            type: 'object',
            properties: {
                model_number: {
                    type: 'string',
                    description: 'The appliance model number to check for'
                },
                part_number: {
                    type: 'string',
                    description: 'Part number to check agianst, optional'
                }
            },
            required: ['model_number']
        }
    },
    {
        name: 'find_parts_by_symptom',
        description: 'Find parts that may fit described problem or symptom',
        input_schema: {
            type: 'object',
            properties: {
                symptom: {
                    type: 'string',
                    description: 'The problem or symptom described by user'
                },
                category: {
                    type: 'string',
                    enum: ['Refrigerator', 'Dishwasher'],
                    description: 'Appliance category, currently focus on these two'
                }
            },
            required: ['symptom']
        }
    }
]

function executeTool(name, input) {
    if (name === 'get_part_by_id') {
        const { part_number } = input
        const part = parts.find(p =>
            p.partSelectNumber?.toLowerCase() === part_number.toLowerCase() ||
            p.manufacturerPartNumber?.toLowerCase() === part_number.toLowerCase()
        )
        return part ? JSON.stringify(part) : `No part found with number ${part_number}`
    }

    if (name === 'check_compatibility') {
        const { model_number, part_number } = input
        const searchParts = part_number
        ? parts.filter(p =>
            p.partSelectNumber?.toLowerCase() === part_number.toLowerCase() ||
            p.manufacturerPartNumber?.toLowerCase() === part_number.toLowerCase()
            )
        : parts

        const compatible = searchParts.filter(p =>
            p.compatibleModels?.some(m =>
                m.model?.toLowerCase() === model_number.toLowerCase()
            )
        )

        return compatible.length > 0
        ? JSON.stringify(compatible.map(p => ({ name: p.name, partSelectNumber: p.partSelectNumber, price: p.price, inStock: p.inStock, url: p.url })))
        : `No compatible parts found for model ${model_number}`
    }

    if (name === 'find_parts_by_symptom') {
        const { symptom, category } = input
        const keywords = symptom.toLowerCase().split(' ')

        const matches = parts.filter(p => {
            if (category && p.category !== category) return false
            return p.symptoms?.some(s =>
                keywords.some(k => s.toLowerCase().includes(k))
            )
        })

        return matches.length > 0
        ? JSON.stringify(matches.map(p => ({ name: p.name, partSelectNumber: p.partSelectNumber, price: p.price, inStock: p.inStock, symptoms: p.symptoms, url: p.url })))
        : `No parts found matching symptom: ${symptom}`
    }

    return 'Unknown tool'
}

app.get('/health', (req, res) => res.json({ status: 'ok', parts: parts.length }))

//prompt
const SYSTEM_PROMPT = `
You are a helpful customer support agent for PartSelect, an appliance parts e-commerce website. 
You help customers with refrigerator and dishwasher parts only.

You can help with:
- Finding parts by part number
- Checking if a part is compatible with a specific appliance model
- Diagnosing problems and recommending parts based on symptoms
- Providing product information, pricing, and availability

You must refuse to answer questions unrelated to refrigerator or dishwasher parts. 
If asked about other appliances or unrelated topics, politely redirect the conversation.

Always be helpful, accurate, and concise. Answer what was asked and don't volunteer information the user didn't request.
When recommending parts, include the part number, price, and availability.
Refer to the existing information from parts. Make no mistakes.
`

app.post('/chat', async (req, res) => {
    const { messages } = req.body

    try {
        let response = await client.messages.create({
            model: 'claude-sonnet-4-5',
            max_tokens: 1024,
            system: SYSTEM_PROMPT,
            tools,
            messages
        })

        const referencedParts = []

        // agentic loop - keep running until no more tool calls
        while (response.stop_reason === 'tool_use') {
            const toolUseBlocks = response.content.filter(b => b.type === 'tool_use')
            
            // execute the tools locally and wrap results in tool_result blocks
            const toolResults = toolUseBlocks.map(toolUse => {
                const result = executeTool(toolUse.name, toolUse.input) 

                //capture part for rendering PartCard
                try {
                    const parsed = JSON.parse(result)
                    if (Array.isArray(parsed)) referencedParts.push(...parsed)
                    else if (parsed.partSelectNumber) referencedParts.push(parsed)
                } catch {}

                return {
                    type: 'tool_result',
                    tool_use_id: toolUse.id,
                    content: result
                }
            })

            // append assistant response and tool results to messages
            messages.push({ role: 'assistant', content: response.content })
            messages.push({ role: 'user', content: toolResults })

            // call again with tool results
            response = await client.messages.create({
                model: 'claude-sonnet-4-5',
                max_tokens: 1024,
                system: SYSTEM_PROMPT,
                tools,
                messages
            })
        }

        const text = response.content.find(b => b.type === 'text')?.text

        const seen = new Set()
        const uniqueParts = referencedParts.filter(p => {
            if (seen.has(p.partSelectNumber)) return false
            seen.add(p.partSelectNumber)
            return true
        })
        res.json({ message: text, parts: uniqueParts })

    } catch (err) {
        console.error(err)
        res.status(500).json({ error: err.message })
    }
})

app.listen(3001, () => console.log('Backend running on port 3001'))