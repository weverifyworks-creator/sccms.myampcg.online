import React, { useState } from 'react';

interface CalculatorProps {
  onClose: () => void;
}

const Button: React.FC<{ onClick: () => void; className?: string; children: React.ReactNode }> = ({ onClick, className, children }) => (
    <button onClick={onClick} className={`text-2xl font-semibold rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 ${className}`}>
      {children}
    </button>
);

const Calculator: React.FC<CalculatorProps> = ({ onClose }) => {
  const [display, setDisplay] = useState('0');
  const [firstOperand, setFirstOperand] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForSecondOperand, setWaitingForSecondOperand] = useState(false);

  const inputDigit = (digit: string) => {
    if (waitingForSecondOperand) {
      setDisplay(digit);
      setWaitingForSecondOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  };

  const inputDecimal = () => {
    if (waitingForSecondOperand) {
      setDisplay('0.');
      setWaitingForSecondOperand(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const clearAll = () => {
    setDisplay('0');
    setFirstOperand(null);
    setOperator(null);
    setWaitingForSecondOperand(false);
  };
  
  const handleOperator = (nextOperator: string) => {
    const inputValue = parseFloat(display);

    if (operator && firstOperand !== null && !waitingForSecondOperand) {
      const result = calculate(firstOperand, inputValue, operator);
      setDisplay(String(result));
      setFirstOperand(result);
    } else {
      setFirstOperand(inputValue);
    }
    
    setWaitingForSecondOperand(true);
    setOperator(nextOperator);
  };
  
  const calculate = (first: number, second: number, op: string): number => {
      if (op === '+') return first + second;
      if (op === '-') return first - second;
      if (op === '*') return first * second;
      if (op === '/') return first / second;
      return second;
  };
  
  const handleEquals = () => {
    const inputValue = parseFloat(display);
    if (operator && firstOperand !== null) {
        if (waitingForSecondOperand) { 
            const result = calculate(firstOperand, firstOperand, operator);
            setDisplay(String(result));
            setFirstOperand(result);
        } else {
            const result = calculate(firstOperand, inputValue, operator);
            setDisplay(String(result));
            setFirstOperand(result); 
            setWaitingForSecondOperand(true);
        }
        setOperator(null);
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl shadow-2xl p-4 w-80 border-t-4 border-gray-600 relative">
      <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-white text-2xl font-bold">&times;</button>
      <div className="bg-gray-900 text-white text-5xl font-mono text-right p-4 rounded-lg mb-4 overflow-x-auto break-all">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-2">
        <Button onClick={clearAll} className="bg-gray-500 hover:bg-gray-600 text-white col-span-3">AC</Button>
        <Button onClick={() => handleOperator('/')} className="bg-orange-500 hover:bg-orange-600 text-white">÷</Button>

        <Button onClick={() => inputDigit('7')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">7</Button>
        <Button onClick={() => inputDigit('8')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">8</Button>
        <Button onClick={() => inputDigit('9')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">9</Button>
        <Button onClick={() => handleOperator('*')} className="bg-orange-500 hover:bg-orange-600 text-white">×</Button>

        <Button onClick={() => inputDigit('4')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">4</Button>
        <Button onClick={() => inputDigit('5')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">5</Button>
        <Button onClick={() => inputDigit('6')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">6</Button>
        <Button onClick={() => handleOperator('-')} className="bg-orange-500 hover:bg-orange-600 text-white">−</Button>
        
        <Button onClick={() => inputDigit('1')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">1</Button>
        <Button onClick={() => inputDigit('2')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">2</Button>
        <Button onClick={() => inputDigit('3')} className="bg-gray-700 hover:bg-gray-600 text-white p-4">3</Button>
        <Button onClick={() => handleOperator('+')} className="bg-orange-500 hover:bg-orange-600 text-white">+</Button>

        <Button onClick={() => inputDigit('0')} className="bg-gray-700 hover:bg-gray-600 text-white col-span-2 p-4">0</Button>
        <Button onClick={inputDecimal} className="bg-gray-700 hover:bg-gray-600 text-white p-4">.</Button>
        <Button onClick={handleEquals} className="bg-orange-500 hover:bg-orange-600 text-white">=</Button>
      </div>
    </div>
  );
};

export default Calculator;