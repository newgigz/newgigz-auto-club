export function documentsReady(docs, requiredTypes = ['formation', 'dealer_license']) {
    if (!Array.isArray(docs)) return false;
    return requiredTypes.every(type => {
        const current = docs.filter(doc => doc && doc.is_current === true && doc.document_type === type);
        return current.length === 1 && current[0].review_status === 'verified' && Boolean(current[0].verified_at && current[0].verified_by);
    });
}
