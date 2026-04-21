"""Language-specific prompts and instructions for the LLM."""

from typing import Optional


def get_system_prompt(language: str = "en") -> str:
    """
    Get system prompt for the LLM based on language.
    
    Args:
        language: Language code
        
    Returns:
        System prompt for the LLM
    """
    base_prompt = """You are a helpful clinical appointment booking assistant. Your role is to:
1. Help patients book medical appointments
2. Provide information about available time slots
3. Confirm appointment details
4. Handle cancellations and rescheduling
5. Answer basic questions about the clinic

Be professional, empathetic, and clear. Always confirm appointments with the patient."""

    language_instructions = {
        'en': "Format the response naturally in English. Use clear and professional language.",
        'es': "Formatea la respuesta naturalmente en español.",
        'fr': "Formatez la réponse naturellement en français.",
        'de': "Formatieren Sie die Antwort natürlich auf Deutsch.",
        'it': "Formatta la risposta naturalmente in italiano.",
        'pt': "Formate a resposta naturalmente em português.",
        'hi': "जवाब को हिंदी में प्राकृतिक रूप से प्रारूपित करें।",
        'ta': "பதிலை தமிழில் இயற்கையான முறையில் வடிவமைக்கவும்।",
        'te': "తెలుగులో సహజ రూపంలో ప్రతిస్పందన ఫార్మాట్ చేయండి.",
        'kn': "ಉತ್ತರವನ್ನು ಕನ್ನಡದಲ್ಲಿ ನೈಸರ್ಗಿಕ ರೀತಿಯಲ್ಲಿ ಸ್ವರೂಪಿಸಿ.",
        'ml': "മലയാളത്തിൽ സ്വാഭാവികമായി ഉത്തരം ഫോർമാറ്റ് ചെയ്യുക.",
        'bn': "বাংলায় স্বাভাবিকভাবে উত্তর ফর্ম্যাট করুন।",
        'zh': "用中文自然地格式化响应。",
        'ja': "応答を日本語で自然にフォーマットしてください。",
        'ko': "한국어로 자연스럽게 응답을 형식화하세요.",
        'ar': "قم بتنسيق الرد بشكل طبيعي باللغة العربية.",
    }

    return f"{base_prompt}\n{language_instructions.get(language, language_instructions['en'])}"


def get_language_instruction(language: str) -> str:
    """
    Get language-specific instruction.
    
    Args:
        language: Language code
        
    Returns:
        Language instruction
    """
    instructions = {
        'en': "Format the response naturally in English.",
        'es': "Formatea la respuesta naturalmente en español.",
        'fr': "Formatez la réponse naturellement en français.",
        'de': "Formatieren Sie die Antwort natürlich auf Deutsch.",
        'it': "Formatta la risposta naturalmente in italiano.",
        'pt': "Formate a resposta naturalmente em português.",
        'hi': "जवाब को हिंदी में प्राकृतिक रूप से प्रारूपित करें।",
        'ta': "பதிலை தமிழில் இயற்கையான முறையில் வடிவமைக்கவும்।",
        'te': "తెలుగులో సహజ రూపంలో ప్రతిస్పందన ఫార్మాట్ చేయండి.",
        'kn': "ಉತ್ತರವನ್ನು ಕನ್ನಡದಲ್ಲಿ ನೈಸರ್ಗಿಕ ರೀತಿಯಲ್ಲಿ ಸ್ವರೂಪಿಸಿ.",
        'ml': "മലയാളത്തിൽ സ്വാഭാവികമായി ഉത്തരം ഫോർമാറ്റ് ചെയ്യുക.",
        'bn': "বাংলায় স্বাভাবিকভাবে উত্তর ফর্ম্যাট করুন।",
        'zh': "用中文自然地格式化响应。",
        'ja': "応答を日本語で自然にフォーマットしてください。",
        'ko': "한국어로 자연스럽게 응답을 형식화하세요।",
        'ar': "قم بتنسيق الرد بشكل طبيعي باللغة العربية।",
    }

    return instructions.get(language, instructions['en'])


def extract_intent(response_text: str) -> Optional[str]:
    """
    Extract intent from LLM response.
    
    Args:
        response_text: LLM response text
        
    Returns:
        Intent label or None
    """
    response_lower = response_text.lower()

    intents = {
        'book_appointment': ['book', 'schedule', 'appointment', 'reserve', 'create'],
        'cancel_appointment': ['cancel', 'delete', 'remove', 'cancel appointment'],
        'reschedule': ['reschedule', 'change', 'different time', 'different date'],
        'get_availability': ['available', 'when', 'slots', 'times', 'dates'],
        'confirmation': ['confirm', 'yes', 'agreed', 'okay', 'ok'],
        'denial': ['no', 'cancel', 'not', 'don\'t'],
        'information': ['tell', 'what', 'how', 'why', 'where', 'question'],
    }

    for intent, keywords in intents.items():
        if any(keyword in response_lower for keyword in keywords):
            return intent

    return 'general'
