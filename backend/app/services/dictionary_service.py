from typing import Dict, List, Optional
from app.services.llm_client import call_llm, extract_json_object, get_active_llm_provider

TECH_GLOSSARY: Dict[str, Dict[str, object]] = {
    "tokenization": {
        "meaning": "Tokenization is the process of dividing text into smaller units called tokens.",
        "simple_explanation": "AI breaks a sentence into smaller pieces so that a language model can process it.",
        "example": "The sentence 'SmartLearn AI helps students' can be divided into tokens like ['Smart', 'Learn', ' AI', ' helps', ' students'].",
        "hindi_explanation": "टोकनाइजेशन (Tokenization) वह प्रक्रिया है जिसमें किसी वाक्य या टेक्स्ट को छोटे-छोटे हिस्सों (टोकन) में तोड़ा जाता है ताकि AI मॉडल उसे आसानी से समझ सके।",
        "related_terms": ["Tokens", "Vocabulary", "Embeddings", "NLP"],
        "category": "LLMs & NLP",
    },
    "embeddings": {
        "meaning": "Embeddings are dense numerical vector representations that capture the semantic meaning of text or data.",
        "simple_explanation": "AI converts words and sentences into lists of numbers so it can measure how similar two ideas are.",
        "example": "Words like 'king' and 'queen' or 'ML' and 'Machine Learning' have vectors that sit close together.",
        "hindi_explanation": "एम्बेडिंग्स (Embeddings) शब्दों या वाक्यों को संख्याओं की सूची (वेक्टर) में बदलती हैं, जिससे कंप्यूटर उनके अर्थ की समानता को गणितीय रूप से समझ पाता है।",
        "related_terms": ["Vector Space", "Cosine Similarity", "Semantic Search", "RAG"],
        "category": "LLMs & Vector Search",
    },
    "rag": {
        "meaning": "Retrieval-Augmented Generation (RAG) is a technique that retrieves relevant documents from a knowledge base before generating an AI response.",
        "simple_explanation": "Instead of guessing from memory alone, the AI reads your uploaded notes first and then answers your question with references.",
        "example": "Asking SmartLearn AI a question about your uploaded Machine Learning PDF and receiving an answer citing Page 3.",
        "hindi_explanation": "RAG (Retrieval-Augmented Generation) एक ऐसी तकनीक है जिसमें AI उत्तर देने से पहले आपके अपलोड किए गए नोट्स या डेटाबेस से सही जानकारी खोजता है और फिर सटीक उत्तर बनाता है।",
        "related_terms": ["Vector Database", "Semantic Search", "Chunking", "LLM"],
        "category": "RAG & AI Systems",
    },
    "transformer": {
        "meaning": "A Transformer is a deep learning architecture that uses self-attention mechanisms to process sequence data in parallel.",
        "simple_explanation": "A smart neural network design that reads all words in a sentence together and learns which words are most important to each other.",
        "example": "GPT, Gemini, and BERT are all built on the Transformer architecture.",
        "hindi_explanation": "ट्रांसफॉर्मर (Transformer) एक डीप लर्निंग आर्किटेक्चर है जो सेल्फ-अटेंशन की मदद से पूरे वाक्य के सभी शब्दों को एक साथ पढ़कर उनके बीच के संबंध समझता है।",
        "related_terms": ["Self-Attention", "Multi-Head Attention", "Encoder", "Decoder"],
        "category": "Deep Learning & LLMs",
    },
    "attention": {
        "meaning": "Attention is a mechanism that lets a neural network assign different importance weights to different parts of the input.",
        "simple_explanation": "Just like a student highlighting key words in a paragraph, attention helps AI focus on the most relevant words.",
        "example": "When translating 'The black cat slept', attention connects 'cat' and 'slept' strongly.",
        "hindi_explanation": "अटेंशन (Attention) एक ऐसी विधि है जिससे AI मॉडल इनपुट के सबसे महत्वपूर्ण शब्दों या हिस्सों पर अधिक ध्यान केंद्रित करता है।",
        "related_terms": ["Self-Attention", "Query-Key-Value", "Transformers", "Context"],
        "category": "Deep Learning & LLMs",
    },
    "overfitting": {
        "meaning": "Overfitting occurs when a machine learning model memorizes training data noise and fails to generalize to new, unseen data.",
        "simple_explanation": "Like memorizing exact practice test answers without understanding the concepts — you score poorly on a new exam.",
        "example": "A model with 99% training accuracy but only 62% test accuracy is overfitting.",
        "hindi_explanation": "ओवरफिटिंग (Overfitting) तब होती है जब मॉडल ट्रेनिंग डेटा को रट लेता है और नए या अनदेखे डेटा पर सही भविष्यवाणी नहीं कर पाता।",
        "related_terms": ["Underfitting", "Regularization", "Cross-Validation", "Generalization"],
        "category": "Machine Learning",
    },
    "backpropagation": {
        "meaning": "Backpropagation is an algorithm that computes gradients of the loss function with respect to neural network weights using the chain rule.",
        "simple_explanation": "The AI checks how wrong its prediction was and sends error signals backward to adjust its internal weights.",
        "example": "During training, backpropagation updates weights after every batch so the error shrinks.",
        "hindi_explanation": "बैकप्रोपेगेशन (Backpropagation) एक एल्गोरिदम है जो मॉडल की गलती (Loss) को पीछे की ओर भेजकर न्यूरल नेटवर्क के वेट्स को सुधारता है।",
        "related_terms": ["Gradient Descent", "Loss Function", "Chain Rule", "Neural Networks"],
        "category": "Deep Learning",
    },
    "recursion": {
        "meaning": "Recursion is a programming technique where a function calls itself to solve smaller instances of the same problem.",
        "simple_explanation": "A function breaks a big task into a smaller identical task until it hits a simple stopping point called the base case.",
        "example": "Calculating `factorial(5)` as `5 * factorial(4)` down to `factorial(1) = 1`.",
        "hindi_explanation": "रिकर्शन (Recursion) प्रोग्रामिंग की वह तकनीक है जिसमें एक फ़ंक्शन किसी बड़ी समस्या को छोटे हिस्सों में बांटने के लिए खुद को ही कॉल करता है।",
        "related_terms": ["Base Case", "Call Stack", "Iteration", "Divide and Conquer"],
        "category": "Programming & DSA",
    },
    "api": {
        "meaning": "An Application Programming Interface (API) is a set of protocols and endpoints that allow software components to communicate.",
        "simple_explanation": "An API works like a waiter taking your order from the frontend app to the backend server and bringing back the response.",
        "example": "Sending a POST request to `/api/chat` to get a tutor answer from FastAPI.",
        "hindi_explanation": "API (Application Programming Interface) नियमों और एंडपॉइंट्स का एक सेट है जो दो सॉफ्टवेयर सिस्टम (जैसे फ्रंटएंड और बैकएंड) को आपस में बात करने देता है।",
        "related_terms": ["REST", "HTTP", "JSON", "Endpoint"],
        "category": "Web & Software Engineering",
    },
    "vector database": {
        "meaning": "A vector database stores high-dimensional embedding vectors and indexes them for fast similarity search.",
        "simple_explanation": "A special kind of database that finds notes by meaning rather than exact word matches.",
        "example": "FAISS and ChromaDB store chunk embeddings so SmartLearn AI can retrieve relevant notes in milliseconds.",
        "hindi_explanation": "वेक्टर डेटाबेस (Vector Database) एम्बेडिंग वेक्टर्स को स्टोर करता है और अर्थ के आधार पर सबसे मिलते-जुलते डेटा को तेजी से खोजता है।",
        "related_terms": ["FAISS", "ChromaDB", "Cosine Similarity", "Embeddings"],
        "category": "RAG & Databases",
    },
}


def explain_technical_word(word: str, context: Optional[str] = None) -> Dict[str, object]:
    cleaned = word.strip()
    key = cleaned.lower()

    # Exact or singularized match in curated glossary
    if key in TECH_GLOSSARY:
        entry = TECH_GLOSSARY[key]
        return {"word": cleaned, **entry}
    if key.rstrip("s") in TECH_GLOSSARY:
        entry = TECH_GLOSSARY[key.rstrip("s")]
        return {"word": cleaned, **entry}

    if get_active_llm_provider() != "local":
        ctx = f"\nContext from student notes: {context}" if context else ""
        system_prompt = (
            "You are SmartLearn AI's Smart Technical Dictionary. "
            "Respond ONLY with valid JSON containing: "
            "meaning (1 concise technical sentence), "
            "simple_explanation (1 easy sentence for beginners), "
            "example (1 practical example), "
            "hindi_explanation (clear explanation in Hindi), "
            "related_terms (array of 4 related CS/AI terms), "
            "category (short subject label)."
        )
        raw = call_llm(system_prompt, f"Explain the technical term: {cleaned}{ctx}", temperature=0.2)
        parsed = extract_json_object(raw)
        if parsed and "meaning" in parsed:
            return {
                "word": cleaned,
                "meaning": str(parsed.get("meaning", "")),
                "simple_explanation": str(parsed.get("simple_explanation", "")),
                "example": str(parsed.get("example", "")),
                "hindi_explanation": str(parsed.get("hindi_explanation", "")),
                "related_terms": list(parsed.get("related_terms", []))[:5],
                "category": str(parsed.get("category", "Computer Science")),
            }

    # Structured fallback for any arbitrary word
    ctx_snippet = f" In your notes, it appears in: \"{context[:140]}...\"" if context else ""
    return {
        "word": cleaned,
        "meaning": f"{cleaned} is a technical concept used in Computer Science, Programming, or AI systems.{ctx_snippet}",
        "simple_explanation": f"Think of {cleaned} as a core building block that helps software or AI models organize, process, or reason about data.",
        "example": f"Students frequently encounter {cleaned} when studying algorithms, system design, or machine learning pipelines.",
        "hindi_explanation": f"{cleaned} कंप्यूटर साइंस और AI से जुड़ा एक महत्वपूर्ण तकनीकी शब्द है, जिसका उपयोग डेटा प्रोसेसिंग या मॉडल को समझने में किया जाता है।",
        "related_terms": ["Algorithm", "Data Structure", "AI Model", "System Design"],
        "category": "Computer Science",
    }
