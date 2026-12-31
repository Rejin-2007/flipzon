import express from 'express';
import { addProduct, productList, productById, changeStock, deleteProduct } from '../controllers/productController.js';
import { upload } from '../configs/multer.js';
import authSeller from '../middleware/authSeller.js';

const productRouter = express.Router();

productRouter.post('/add', upload.array("images", 4), authSeller, addProduct);
productRouter.get('/list', productList);
productRouter.get('/id', productById);
productRouter.post('/stock', authSeller, changeStock);
productRouter.delete('/delete', authSeller, deleteProduct);

export default productRouter;
