import express from "express"
import { BACKEND_URL } from "@repo/common/config"

const app = express();

console.log(BACKEND_URL);

app.get("/", function(req, res) {
    res.status(200).json({
        message: "server running fine",
    })
})

app.listen(3002, () => console.log("application running on port 3000"));