const express = require("express");
const cors = require("cors");
require("dotenv").config();
const app = express();

app.use(cors());
app.use(express.json());

const port = process.env.PORT || 5000;

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.tjqypvp.mongodb.net/?appName=Cluster0`;
// console.log(uri);
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    // task to comment
    // await client.connect();

    // Define database and collections
    const database = client.db("comforts_admin");
    const productsCollection = database.collection("products");
    const usersCollection = database.collection("users");

    // POST - addedProducts
    app.post("/add", async (req, res) => {
      try {
        const product = req.body;
        const { date } = req.body;
        const formattedDate = new Date(date);

        // console.log("before added", product);
        if (!product.title) {
          return res
            .status(400)
            .send({ success: false, message: "Title is required" });
        }

        if (product.image === undefined) {
          product.image = "";
        }

        await productsCollection.insertOne({
          ...product,
          date: formattedDate,
          image: product.image || "",
        });
        // console.log("after added", product);
        res
          .status(201)
          .send({ success: true, message: "Product added successfully" });
      } catch (error) {
        // console.error(error);
        res.status(500).send({ success: false, message: "Server error" });
      }
    });

    // ------------------- USER REGISTRATION
    app.post("/register", async (req, res) => {
      const { name, email, password } = req.body;
      // console.log({ name, email, password })

      if (!name || !email || !password) {
        return res
          .status(400)
          .send({ success: false, message: "Missing fields" });
      }

      const existingUser = await usersCollection.findOne({ email });
      if (existingUser) {
        return res
          .status(409)
          .send({ success: false, message: "User already exists" });
      }
      // console.log({ name, email, password })

      await usersCollection.insertOne({ name, email, password });

      res.send({ success: true, message: "User registered successfully" });
    });

    // ------------------------- USER LOGIN
    app.post("/login", async (req, res) => {
      const { email, password } = req.body;

      const user = await usersCollection.findOne({ email });

      if (!user || user.password !== password) {
        return res
          .status(401)
          .send({ success: false, message: "Invalid credentials" });
      }

      res.send({ success: true, message: "Login successful", user });
    });

    // GET - all products
    app.get("/products", async (req, res) => {
      try {
        const products = await productsCollection.find().toArray();
        // console.log(products)
        res.send(products);
      } catch (err) {
        // console.error(err);
        res.status(500).send({ message: "Server error" });
      }
    });
    // GET - all users
    app.get("/users", async (req, res) => {
      try {
        const users = await usersCollection.find().toArray();
        // console.log(users)
        res.send(users);
      } catch (err) {
        // console.error(err);
        res.status(500).send({ message: "Server error" });
      }
    });

    // GET - single product by ID
    app.get("/products/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const product = await productsCollection.findOne({
          _id: new ObjectId(id),
        });
        if (!product)
          return res.status(404).send({ message: "Product not found" });
        res.send(product);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: "Server error" });
      }
    });

    // DELETE - delete product
    app.delete("/products/:id", async (req, res) => {
      const id = req.params.id;
      const result = await productsCollection.deleteOne({
        _id: new ObjectId(id),
      });
      if (result.deletedCount > 0) {
        res.send({ success: true, message: "Product deleted successfully" });
      } else {
        res.status(404).send({ success: false, message: "Product not found" });
      }
    });

    // EDIT -  product details info
    app.patch("/products/:id", async (req, res) => {
      try {
        const id = req.params.id;

        // Validate ID format
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ message: "Invalid product ID" });
        }

        const updatedProductInfo = req.body;

        const result = await productsCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedProductInfo }
        );

        if (result.modifiedCount === 0) {
          return res
            .status(404)
            .json({ message: "Product not found or no changes applied" });
        }

        res.json({ message: "Product updated successfully" });
      } catch (error) {
        console.error("Error updating product:", error);
        res.status(500).json({ message: "Internal server error" });
      }
    });

    // task to comment
    // await client.db("admin").command({ ping: 1 });
    // console.log(
    //   "Pinged your deployment. You successfully connected to MongoDB!"
    // );
  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
