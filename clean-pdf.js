const fs = require('fs');
const content = fs.readFileSync('pdf-output-utf8.txt', 'utf8');

// The output has words separated by tons of spaces.
// Let's split by newlines, replace multiple spaces with a single space, and print lines that have letters.

const lines = content.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(line => line.length > 0);

lines.forEach((line, index) => {
    console.log(`${index}: ${line}`);
});
