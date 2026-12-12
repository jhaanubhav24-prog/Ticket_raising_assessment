import jwt from "jsonwebtoken";


const createToken = (id, name, email, role) => {
    if (!id || !name || !email)
        {
            throw new Error('Please Provide id, name and email');
        }
    
        const token = jwt.sign({ id, name, email, role: role || "" }, process.env.JWT_SECRET, { expiresIn: "1d" });
    
        return token;
}
export default createToken;