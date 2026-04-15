import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { getUserByEmail, createUser } from "@/models/usuarios.model";

// 🔐 Generar contraseña temporal
function generarPasswordTemporal() {
  return Math.random().toString(36).slice(-8);
}

export async function POST(req: NextRequest) {
  try {
    const { nombre, email, telefono, rol_id, datos_adicionales } = await req.json();

    // Validaciones básicas
    if (!nombre || !email || !telefono || !rol_id) {
      return NextResponse.json(
        { error: "Campos obligatorios faltantes" },
        { status: 400 }
      );
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "El correo ya está registrado" },
        { status: 409 }
      );
    }

    // 🔐 Generar contraseña temporal
    const passwordTemp = generarPasswordTemporal();
    const hashedPassword = await bcrypt.hash(passwordTemp, 10);

    // 💾 Guardar usuario
    await createUser(
      nombre,
      Number(telefono),
      email,
      hashedPassword,
      Number(rol_id),
      datos_adicionales
    );

    // 📧 Configurar envío de correo
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // ✉️ Enviar correo
    await transporter.sendMail({
      from: `"Hospital" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Registro exitoso",
      html: `
        <h2>Hola ${nombre}</h2>
        <p>Tu cuenta ha sido creada correctamente.</p>
        <p><b>Contraseña temporal:</b> ${passwordTemp}</p>
        <p>Por favor cámbiala al iniciar sesión.</p>
      `,
    });

    return NextResponse.json(
      { message: "Usuario creado y correo enviado" },
      { status: 201 }
    );

  } catch (error) {
    console.error("Error en registro:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}