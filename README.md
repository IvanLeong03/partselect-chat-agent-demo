## Overview

This is a customer service chat agent for PartSelect. Customers can ask questions about specific parts, installation and general troubleshooting. Examples of allowed questions include 'does this part fit in my appliance', 'what parts to get if my fridge door keeps swinging open', and 'what should I do if my dishes come out wet after a full cycle', among others. As it is limited to refrigerators and dishwashers, any questions that are not relevant to parts for these appliances will be declined.


## Architecture

The whole pipeline is as follows:
React --> Express --> Anthropic API + parts.json


## Design decisions

Building the tool took few steps

Phase 1: Scraping
I scraped product pages from PartSelect using Puppeteer, extracting general product information (name, part numbers, price, stock status), symptoms each part fixes, parts it replaces, and compatible appliance models. The results were saved to a local JSON file.

Phase 2: Backend
On startup, the Express server loads the parts data from JSON into memory. Three tools are defined for the agent: looking up a part by its PartSelect or manufacturer number, checking which parts are compatible with a given appliance model, and finding parts that match a described symptom. These cover the most common types of questions a customer would have, and map directly to the data available in the scraped dataset.

Phase 3: API call
When a message comes in, it is sent to the Anthropic API along with the tool definitions. Anthropic decides which tool to call and returns a `tool_use` block in `response.content`. The server runs `executeTool` locally with the provided inputs, then sends the results back to Anthropic as `tool_result`. This loop continues until Anthropic produces a final text response, which is returned to the frontend alongside any parts that were looked up during the process.

Phase 4: Frontend
User messages appear on the right and agent responses on the left, following a standard messaging layout. If the response involved one or more specific parts, a Part Card is rendered beneath the message, showing the part details and a link to the product page on PartSelect.



## Setup Instructions

The backend runs on Port 3001, while the frontend runs on Port 5173.

For the backend: from the */backend* directory, run `npm run dev` in the terminal then go to localhost:3001/

For the frontend: from the */frontend* directory, run 
`npm run dev` in the terminal, then go to localhost:5173/


## Limitations

1. JSON, SQL or Vector DB

This tool can only retrieve information about the 20 parts stored, although the dataset can be easily enlarged by scraping more part pages, since PartSelect has a consistent page format for different products.

If the data size was larger, I would opt for storing the information in an SQL database, with tables for PartSelect Number and product name, appliances they work for, etc.

As for problems the part fixes, each part typically address multiple symptoms. I would use a vector to encode the descriptions. If the user asked a question like 'my dishwasher isn't drying the dishes after the cycle', the message gets tokenised and stored as a vector, allowing for easier comparison with the symptoms targeted by each part in the database

2. What I would add with more time
- I'd scrape a larger catalog, first to cover more parts for dishwashers and refrigerators, then expand to other appliances
- With vectors, tokenised symptom matching will be more accurate
- Streaming the agent response: currently it shows the loading dots until the entire response is done, and it appears all at once
- Trimming the context: if the conversation goes on for a long time, every previous message gets included in `messages`. As this is a small scale product demo, I have decided to do that, but at a larger production scale, I would exclude the earliest messages once the input tokens count exceeded a preset limit
- With user identifiers (such as email or account name), order status lookup could be added. I believe this is a very useful feature that customers desire from a customer service agent