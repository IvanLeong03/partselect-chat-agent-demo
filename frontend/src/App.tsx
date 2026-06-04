import { useState, useEffect, useRef } from 'react'
import './App.css'
import PsLogoImg from './assets/ps.png'
import { sendMessage } from './services/chatService'
import ReactMarkdown from 'react-markdown'
import PartCard from './PartCard'
import { type Message } from './types'

const STARTER_PROMPTS = [
    'How can I install part number PS11752778?',
    'Is this part compatible with my WDT780SAEM1 model?',
    'The ice maker on my Whirlpool fridge is not working. How can I fix it?'
]

function App() {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const bottomRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, loading])

    async function handleSend(text?: string) {
        const content = text ?? input.trim()
        if (!content || loading) return
    
        const newMessages: Message[] = [...messages, { role: 'user', content }]
        setMessages(newMessages)
        setInput('')
        setLoading(true)
    
        try {
            const data = await sendMessage(newMessages)
            setMessages([...newMessages, { role: 'assistant', content: data.message, parts: data.parts ?? [] }])
        } catch {
            setMessages([...newMessages, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }])
        } finally {
            setLoading(false)
        }
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }
 

    return (
        <div className='h-screen flex flex-col'>
            {/* header */}
            <header className='w-full max-h-30 px-4 py-2 border-b-2 border-gray-100'>
                <div className="w-4/5 md:w-1/2 flex items-center">
                    <img src={PsLogoImg} className='h-16' alt='PartSelect Logo'/>
                    <h1 className='text-lg md:text-xl xl:text-2xl font-semibold text-primary ml-4'>PartSelect Parts Assistant Chat</h1>
                </div>                
            </header>

            {/* chat messages */}
            <main className='flex-1 overflow-y-auto p-4 space-y-4'>
                <h3 className='text-center text-gray-500 text-sm w-3/4 mx-auto'>
                    This service only supports questions regarding refrigerator and dishwasher parts at the moment
                </h3>

                {messages.length === 0 && (
                    <div className="flex flex-col gap-4">
                        <div className="space-y-1">
                            <h2 className='text-lg font-medium text-primary'>
                                How can I help you today?
                            </h2>
                            <p className='text-sm text-gray-400'>
                                Feel free to ask for anything about refrigerator and dishwasher parts: finding suitable parts, compatibility with appliances,
                                installation instructions, troubleshooting, etc.
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-4 w-full max-w-xl">
                            {STARTER_PROMPTS.map((prompt) => (
                                <button
                                    key={prompt}
                                    onClick={() => handleSend(prompt)}
                                    className="text-left text-sm px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:border-primary hover:text-primary hover:bg-teal-50 transition-all"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>

                    </div>
                )}

                {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div
                            className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm leading-relaxed ${
                            msg.role === 'user'
                            ? 'bg-primary text-white rounded-br-sm whitespace-pre-wrap'
                            : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                        }`}
                        >
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                        {msg.parts && msg.parts.length > 0 && (
                            <div className="flex flex-col gap-4 my-2">
                                {msg.parts.map(part => (
                                    <PartCard key={part.partSelectNumber} part={part}/>
                                ))}
                            </div>
                        )}
                        </div>
                    </div>
                ))}

                { loading && (
                    <div className="flex justify-start">
                        <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1 items-center">
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                        </div>
                    </div>

                )}

                <div ref={bottomRef}/>

            </main>

            {/* text input and send */}
            <div className="w-full flex justify-between gap-2 p-4">
                <input
                    className='px-2 rounded-xl w-full border border-gray-300 focus:outline-none focus:border-primary/70 transition-colors'
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder='Enter your message'
                    onKeyDown={handleKeyDown}
                    disabled={loading}
                >
                </input>
                <button
                    type='button'
                    disabled={!input.trim() || loading}
                    onClick={() => handleSend()}
                    className='rounded-lg px-8 py-2 bg-primary text-white hover:text-white/60 disabled:cursor-not-allowed'
                >
                    Send
                </button>

            </div>

        </div>
    )
}

export default App
