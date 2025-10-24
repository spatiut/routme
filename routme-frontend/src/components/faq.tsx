'use client';

import { useState } from 'react';

const faqData = [
    { question: 'Styate’de araba kiralamak için neye ihtiyacım var?', answer: 'Geçerli bir ehliyet, onaylı hesap ve ödeme yöntemi gereklidir.' },
    { question: 'Kendi sigortamı kullanabilir miyim?', answer: 'Evet, bazı durumlarda kendi sigortanızı kullanabilirsiniz.' },
    { question: 'Başkası kiraladığım arabayı kullanabilir mi?', answer: 'Evet, ancak ek sürücü olarak eklenmiş ve onaylanmış olması gerekir.' },
    { question: 'Araçları havaalanında bulabilir miyim?', answer: 'Birçok host havaalanı teslimatı sunar.' },
    { question: 'Temizlik ve güvenlik politikaları nelerdir?', answer: 'Araçların hijyen standartlarına uygun olması beklenir.' },
    { question: 'Arabayı kapıma getirtebilir miyim?', answer: 'Evet, host ile anlaşırsanız teslimat yapılabilir.' },
    { question: 'Rezervasyon iptal politikası nasıldır?', answer: 'Rezervasyon tarihinden 24 saat öncesine kadar ücretsiz iptal mümkündür.' },
];

export default function FaqSection() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const toggleFAQ = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <div className="max-w-6xl mx-auto px-4 py-16">
            <h2 className="text-3xl font-bold text-center mb-10">Sıkça Sorulan Sorular</h2>
        
            <div className="grid md:grid-cols-2 gap-8">
                {faqData.map((faq, index) => (
                    <div key={index} className="border-b pb-4">
                        <div className='flex'>
                            <button
                                onClick={() => toggleFAQ(index)}
                                className="w-full text-left flex justify-between items-center py-2 font-medium text-gray-700"
                            >
                                {faq.question}
                                <span className="ml-2 break-all">{openIndex === index ? '-' : '+'}</span>
                            </button>
                        </div>
                        <div className='flex'>
                            {openIndex === index && (
                                <p className="break-words text-[#121214] text-base font-light tracking-[0] leading-[22px] normal-case ml-4 m-0">{faq.answer}</p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}