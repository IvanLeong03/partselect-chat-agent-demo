import { type Part } from "./types"

function PartCard({ part } : { part: Part }) {
    return (
        <div className="rounded-xl bg-secondary p-4 flex flex-col">
            {part?.name && (
                <h3 className="text-lg font-medium tracking-wide">{part.name}</h3>
            )}
            {part?.partSelectNumber && (
                <p className="text-sm">
                    <span>
                        PartSelect number:
                    </span>
                    <span className="text-primary font-semibold mx-1">
                        {part.partSelectNumber}
                    </span>                    
                </p>
            )}
            <p className="my-4 text-base">
                {part?.price && (
                    <span>${part.price}</span>
                )}
                <span className="mr-2">,</span>
                {part?.inStock && (
                    <span>Currently {part.inStock}</span>
                )}
            </p>
            
            {part?.url && (
                <a href={part.url} className="hover:underline hover:text-primary" target="_blank" rel="noreferrer noopener">
                    View on PartSelect
                </a>
            )}
        </div>
    )
}

export default PartCard