export function getAuthorNameFromDoc(doc) {
  if (!doc) return 'Usuário';
  return (
    doc?.author?.name ||                       
    doc?.authorName ||                         
    doc?.user?.displayName ||                  
    (doc?.author?.email ? doc.author.email.split('@')[0] : null) ||
    (doc?.email ? doc.email.split('@')[0] : null) ||
    'Usuário'
  );
}
