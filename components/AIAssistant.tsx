

import React, { useState, useEffect, useRef } from 'react';
import { Message } from '../types';
import { startChatSession } from '../services/geminiService';
import { Chat, GenerateContentResponse } from '@google/genai';


interface AIAssistantProps {
  onClose: () => void;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ onClose }) => {
  const [messages, setMessages] = useState<Message[]>([{ sender: 'ai', text: 'Hello! How can I assist you today?' }]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setChat(startChatSession());
    } catch (err) {
      console.error("Failed to initialize AI Chat:", err);
      const errorMessage = err instanceof Error ? err.message : "Could not start AI Assistant. Please check configuration.";
      setError(errorMessage);
      setMessages(prev => [...prev, { sender: 'ai', text: errorMessage }]);
    }
  }, []);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || !chat) {
        if (!chat) {
            setError("AI Assistant is not available. Please check configuration.");
        }
        return;
    }

    const newUserMessage: Message = { sender: 'user', text: userInput };
    setMessages(prevMessages => [...prevMessages, newUserMessage]);
    const currentInput = userInput;
    setUserInput('');
    setIsLoading(true);
    setError(null);

    try {
      const response: GenerateContentResponse = await chat.sendMessage({ message: currentInput });
      const aiText = response.text;
      
      if (aiText) {
        const newAiMessage: Message = { sender: 'ai', text: aiText };
        setMessages(prevMessages => [...prevMessages, newAiMessage]);
      } else {
        throw new Error('Received an empty response from the AI.');
      }
    } catch (err) {
      console.error('An error occurred during API call:', err);
      const errorMessageText = 'Sorry, I encountered an error. Please try again.';
      setError(errorMessageText);
      const errorMessage: Message = { sender: 'ai', text: errorMessageText };
      setMessages(prevMessages => [...prevMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl h-[80vh] flex flex-col border-t-8 border-purple-600">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-black">AI Assistant</h2>
            <button onClick={onClose} className="text-gray-600 hover:text-black text-2xl font-bold">&times;</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50 rounded-lg space-y-4">
            {messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${msg.sender === 'user' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-black'}`}>
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                </div>
            ))}
            {isLoading && (
                 <div className="flex justify-start">
                    <div className="max-w-lg px-4 py-2 rounded-2xl bg-gray-200 text-black">
                        <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse"></div>
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse [animation-delay:0.1s]"></div>
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                        </div>
                    </div>
                </div>
            )}
            <div ref={messagesEndRef} />
        </div>
        {error && <p className="text-red-500 text-sm text-center mt-2">{error}</p>}
        <form onSubmit={handleSendMessage} className="mt-4 flex gap-2">
            <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Ask me anything..."
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                disabled={isLoading || !chat}
            />
            <button type="submit" className="py-3 px-6 rounded-lg font-bold text-white bg-purple-600 hover:bg-purple-700 transition-colors disabled:bg-purple-300" disabled={isLoading || !chat}>
                Send
            </button>
        </form>
    </div>
  );
};

export default AIAssistant;