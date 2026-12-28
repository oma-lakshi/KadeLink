const code = location.hash.slice(1).replace(/\D/g, '').slice(0, 6)
c.textContent = code
b.onclick = () => navigator.clipboard.writeText(code).then(() => b.textContent = 'Copied')
