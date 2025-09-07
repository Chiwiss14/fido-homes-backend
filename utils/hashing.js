const bcrypt = require('bcrypt'); 
const { createHmac } = require('crypto'); 
const crypto = require('crypto'); 

exports.doHash = async (value, saltValue) => {
    const result = await bcrypt.hash(value, saltValue); 
    return result;
}

exports.doHashValidation = async (value, hashedValue) => { 
    const result = await bcrypt.compare(value, hashedValue); 
    return result;
}

exports.hmacHash = (value, key) => { 
    const result = createHmac('sha256', key).update(value).digest('hex');
    return result;
}