import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Invoice, Stamp } from '../types';
import { blobToBase64 } from './emailService';


const StampRenderer: React.FC<{ stamp: Stamp }> = ({ stamp }) => {
    const stampStyles: Record<Stamp['type'], { border: string; text: string }> = {
        Received: { border: '4px double #3B82F6', text: '#3B82F6' },
        Accepted: { border: '4px double #10B981', text: '#10B981' },
        Denied: { border: '4px double #EF4444', text: '#EF4444' },
        File: { border: '4px double #6B7280', text: '#6B7280' },
        Paid: { border: '4px double #059669', text: '#059669' },
        'Payment Due': { border: '4px double #D97706', text: '#D97706' },
    };
    const styles = stampStyles[stamp.type] || stampStyles.File;

    const stampOuterStyle: React.CSSProperties = {
        position: 'absolute',
        left: `${stamp.x}%`,
        top: `${stamp.y}%`,
        transform: 'translate(-50%, -50%)',
    };

    const stampInnerStyle: React.CSSProperties = {
        border: styles.border,
        padding: '8px 16px',
        fontFamily: "'Courier New', Courier, monospace",
        fontWeight: 'bold',
        textTransform: 'uppercase',
        borderRadius: '4px',
        transform: 'rotate(-10deg)',
        opacity: 0.8,
        textAlign: 'center',
        background: 'rgba(255, 255, 255, 0.8)',
        color: styles.text,
    };

    const dateStyle: React.CSSProperties = {
        fontSize: '0.8em',
        marginTop: '4px',
        fontWeight: 'normal',
    };

    return React.createElement('div', { style: stampOuterStyle },
        React.createElement('div', { style: stampInnerStyle },
            React.createElement('span', null, stamp.type),
            React.createElement('div', { style: dateStyle }, stamp.date)
        )
    );
};

// A temporary, simplified, non-interactive component just for rendering.
const InvoiceRenderer: React.FC<{ invoice: Invoice, onRendered: () => void }> = ({ invoice, onRendered }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onRendered();
        }, 100); 
        return () => clearTimeout(timer);
    }, [onRendered]);

    const headerLogo = React.createElement('h1', { style: { fontSize: '2.5rem', fontWeight: 'bold', color: '#1F2937' } }, 'AMPCG LLP');
    
    return React.createElement('div', {
        id: `invoice-render-area-${invoice.id}`,
        className: "p-8 bg-white text-gray-800",
        style: { width: '8.5in', fontFamily: 'sans-serif', color: 'black', position: 'relative' }
    },
        // Stamps layer
        React.createElement('div', { style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', zIndex: 10 }}, 
            invoice.stamps?.map(stamp => React.createElement(StampRenderer, { key: stamp.id, stamp }))
        ),
        // Content layer
        React.createElement('div', null,
            // Header
            React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' } },
                React.createElement('div', null,
                    headerLogo,
                    React.createElement('p', { style: { color: '#6B7280', marginTop: '8px' } }, 'www.MyAMPCaps.com')
                ),
                React.createElement('div', { style: { textAlign: 'right' } },
                    React.createElement('h2', { style: { fontSize: '1.875rem', fontWeight: 'bold', color: '#1F2937' } }, invoice.status === 'Paid' ? 'RECEIPT' : 'INVOICE'),
                    React.createElement('p', { style: { color: '#6B7280' } }, `Ref #: ${invoice.id}`),
                    React.createElement('p', { style: { color: '#6B7280' } }, `Date: ${invoice.date}`)
                )
            ),
            // Bill To
            React.createElement('div', { style: { marginBottom: '32px' } },
                React.createElement('h3', { style: { fontSize: '1.125rem', fontWeight: 'bold', color: '#374151', marginBottom: '8px' } }, 'Bill To:'),
                React.createElement('p', { style: { color: '#4B5563' } }, invoice.client),
                React.createElement('p', { style: { color: '#4B5563' } }, invoice.email)
            ),
            // Table
            React.createElement('table', { style: { width: '100%', marginBottom: '32px', borderCollapse: 'collapse' } },
                React.createElement('thead', null,
                    React.createElement('tr', { style: { backgroundColor: '#F3F4F6' } },
                        React.createElement('th', { style: { textAlign: 'left', padding: '12px', fontWeight: 'bold', color: '#374151' } }, 'Description'),
                        React.createElement('th', { style: { textAlign: 'right', padding: '12px', fontWeight: 'bold', color: '#374151' } }, 'Amount')
                    )
                ),
                React.createElement('tbody', null,
                    React.createElement('tr', null,
                        React.createElement('td', { style: { padding: '12px', borderBottom: '1px solid #E5E7EB', whiteSpace: 'pre-wrap' } }, invoice.description || 'Services Rendered'),
                        React.createElement('td', { style: { padding: '12px', borderBottom: '1px solid #E5E7EB', textAlign: 'right', verticalAlign: 'top' } }, `$${invoice.subtotal.toFixed(2)}`)
                    )
                )
            ),
            // Totals
            React.createElement('div', { style: { textAlign: 'right' } },
                React.createElement('p', { style: { color: '#4B5563' } }, `Subtotal: $${invoice.subtotal.toFixed(2)}`),
                React.createElement('p', { style: { color: '#4B5563' } }, `Tax (6.25%): $${invoice.tax.toFixed(2)}`),
                React.createElement('h3', { style: { fontSize: '1.5rem', fontWeight: 'bold', marginTop: '8px' } }, `Total: $${invoice.total.toFixed(2)}`)
            ),
            // Footer
            React.createElement('div', { style: { marginTop: '48px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem' } },
                React.createElement('p', null, 'Thank you for your business!'),
                React.createElement('p', null, 'Payment is due within 30 days.'),
                React.createElement('div', { style: { marginTop: '16px' } },
                    React.createElement('h4', { style: { fontWeight: 'bold', color: '#374151' } }, 'To Submit Payment:'),
                    React.createElement('a', { href: "https://payment.ampcgllp.com", target: "_blank", rel: "noopener noreferrer", style: { color: '#2563EB', textDecoration: 'underline' } },
                        'payment.ampcgllp.com'
                    )
                )
            )
        )
    );
};


export const getJsPDFClass = () => {
    if (jsPDF) return jsPDF;
    const win = window as any;
    if (win.jspdf?.jsPDF) return win.jspdf.jsPDF;
    if (win.jsPDF) return win.jsPDF;
    if (win.jspdf && typeof win.jspdf === 'function') return win.jspdf;
    return null;
};

export const getHtml2Canvas = () => {
    if (html2canvas) return html2canvas;
    const win = window as any;
    return win.html2canvas || null;
};

export const exportElementToPdf = async (elementOrId: HTMLElement | string | null, filename: string): Promise<boolean> => {
    let element: HTMLElement | null = null;
    if (typeof elementOrId === 'string') {
        element = document.getElementById(elementOrId);
    } else {
        element = elementOrId;
    }

    if (!element) {
        console.warn("Printable element not found for PDF export, attempting window.print()");
        try { window.print(); } catch (e) { console.error("window.print failed", e); }
        return false;
    }

    const JsPDFClass = getJsPDFClass();
    const html2canvasFn = getHtml2Canvas();

    if (!JsPDFClass || !html2canvasFn) {
        console.warn("PDF libraries not ready, attempting window.print()");
        try { window.print(); } catch (e) { console.error("window.print failed", e); }
        return false;
    }

    try {
        const pages = element.querySelectorAll('.tic-page, .pdf-page, .printable-page');
        const cleanName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;

        if (pages.length > 1) {
            const pdf = new JsPDFClass({ orientation: 'portrait', unit: 'in', format: 'letter' });
            for (let i = 0; i < pages.length; i++) {
                if (i > 0) pdf.addPage();
                const pageCanvas = await html2canvasFn(pages[i] as HTMLElement, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    allowTaint: true,
                    backgroundColor: '#ffffff'
                });
                const imgData = pageCanvas.toDataURL('image/png');
                pdf.addImage(imgData, 'PNG', 0, 0, 8.5, 11);
            }
            pdf.save(cleanName);
            return true;
        } else {
            const canvas = await html2canvasFn(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                allowTaint: true,
                backgroundColor: '#ffffff',
                windowWidth: element.scrollWidth || 1200,
                windowHeight: element.scrollHeight || 1600,
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new JsPDFClass({
                orientation: 'portrait',
                unit: 'px',
                format: [canvas.width, canvas.height],
            });
            pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
            pdf.save(cleanName);
            return true;
        }
    } catch (err) {
        console.error("PDF Export error:", err);
        try { window.print(); } catch (e) { console.error("window.print failed", e); }
        return false;
    }
};

export const generateInvoicePdfAsBase64 = async (invoice: Invoice): Promise<string> => {
    return new Promise((resolve, reject) => {
        const tempContainer = document.createElement('div');
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.top = '-9999px';
        document.body.appendChild(tempContainer);
        
        const root = createRoot(tempContainer);

        const onRendered = async () => {
            try {
                const JsPDF = getJsPDFClass();
                const html2canvas = getHtml2Canvas();
                const input = document.getElementById(`invoice-render-area-${invoice.id}`);
                
                if (!input || !JsPDF || !html2canvas) {
                    throw new Error("Could not find the rendered invoice element or PDF dependencies.");
                }

                const canvas = await html2canvas(input, { scale: 2, useCORS: true });
                const imgData = canvas.toDataURL('image/png');
                const pdf = new JsPDF({ orientation: 'portrait', unit: 'px', format: [canvas.width, canvas.height] });
                pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
                
                const pdfBlob = pdf.output('blob');
                const base64String = await blobToBase64(pdfBlob);
                resolve(base64String);

            } catch (error) {
                console.error("Error during PDF generation:", error);
                reject(new Error("Failed to generate PDF from invoice."));
            } finally {
                root.unmount();
                document.body.removeChild(tempContainer);
            }
        };

        root.render(React.createElement(InvoiceRenderer, { invoice, onRendered }));
    });
};