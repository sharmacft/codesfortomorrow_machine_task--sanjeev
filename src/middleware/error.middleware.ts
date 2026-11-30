import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../types';

export const errorHandler: ErrorRequestHandler = (err:unknown,_req,res,_next) => {
    if (err instanceof ZodError) {res.status(400).json({error:'Invalid input',details:err.issues});return;}
    if (err instanceof HttpError) {res.status(err.status).json({error:err.message});return;}
    if (err instanceof SyntaxError && 'status' in err && err.status===400) {res.status(400).json({error:'Invalid JSON'});return;}
    if (typeof err==='object' && err!==null && 'status' in err && err.status===413) {res.status(413).json({error:'Payload too large'});return;}
    console.error(err);
    res.status(500).json({error:'Internal server error'});
  };
