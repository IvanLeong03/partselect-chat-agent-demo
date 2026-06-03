export type Part = {
    name: string
    partSelectNumber: string
    price: string
    inStock: string
    url: string
}

export type Message = {
    role: 'user' | 'assistant'
    content: string
    parts?: Part[]
}